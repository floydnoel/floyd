/**
 * Track relationships between files in a codebase
 * Builds a dependency graph without external tools
 */

import { readFile } from 'fs/promises';
import { dirname, join, resolve } from 'path';
import { CodeParser } from './code-parser.js';

export class FileRelationships {
  constructor() {
    this.parser = new CodeParser();
    this.graph = new Map(); // filepath -> { imports: Set, exports: Set, dependents: Set }
    this.symbolIndex = new Map(); // symbol -> Set of files that define it
    this.cache = new Map(); // filepath -> parse result
  }

  /**
   * Analyze a file and its relationships
   */
  async analyzeFile(filepath) {
    const absolutePath = resolve(filepath);

    // Check cache
    if (this.cache.has(absolutePath)) {
      return this.cache.get(absolutePath);
    }

    try {
      const content = await readFile(absolutePath, 'utf8');
      const parseResult = this.parser.parse(content, filepath);

      // Initialize graph node if needed
      if (!this.graph.has(absolutePath)) {
        this.graph.set(absolutePath, {
          imports: new Set(),
          exports: new Set(),
          dependents: new Set(),
        });
      }

      const node = this.graph.get(absolutePath);

      // Process imports
      for (const importPath of parseResult.symbols.imports) {
        const resolvedImport = await this.resolveImport(importPath, absolutePath);
        if (resolvedImport) {
          node.imports.add(resolvedImport);

          // Add reverse dependency
          if (!this.graph.has(resolvedImport)) {
            this.graph.set(resolvedImport, {
              imports: new Set(),
              exports: new Set(),
              dependents: new Set(),
            });
          }
          this.graph.get(resolvedImport).dependents.add(absolutePath);
        }
      }

      // Process exports and index symbols
      const allSymbols = [
        ...parseResult.symbols.functions,
        ...parseResult.symbols.classes,
        ...parseResult.symbols.variables,
        ...parseResult.symbols.interfaces,
        ...parseResult.symbols.types,
        ...parseResult.symbols.enums,
      ];

      for (const symbol of allSymbols) {
        node.exports.add(symbol);

        // Add to symbol index
        if (!this.symbolIndex.has(symbol)) {
          this.symbolIndex.set(symbol, new Set());
        }
        this.symbolIndex.get(symbol).add(absolutePath);
      }

      // Cache the result
      this.cache.set(absolutePath, parseResult);

      return parseResult;
    } catch (error) {
      return {
        error: error.message,
        filepath: absolutePath,
      };
    }
  }

  /**
   * Resolve an import path to an absolute file path
   */
  async resolveImport(importPath, fromFile) {
    const fromDir = dirname(fromFile);

    // Handle relative imports
    if (importPath.startsWith('.')) {
      const resolved = join(fromDir, importPath);

      // Try different extensions
      const extensions = ['.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs', '/index.js'];
      for (const ext of extensions) {
        try {
          const testPath =
            resolved.endsWith('.js') || resolved.endsWith('.ts') ? resolved : resolved + ext;
          await readFile(testPath);
          return resolve(testPath);
        } catch {
          // Try next extension
        }
      }
    }

    // Handle node_modules imports (simplified)
    // In a real implementation, we'd walk up the directory tree looking for node_modules
    const nodeModulesPath = join(process.cwd(), 'node_modules', importPath);
    try {
      // Check if it's a directory with package.json
      const packageJsonPath = join(nodeModulesPath, 'package.json');
      const packageJson = JSON.parse(await readFile(packageJsonPath, 'utf8'));
      const main = packageJson.main || 'index.js';
      const mainPath = join(nodeModulesPath, main);
      await readFile(mainPath);
      return resolve(mainPath);
    } catch {
      // Not a valid node_modules import
    }

    return null;
  }

  /**
   * Build a complete dependency graph for a set of files
   */
  async buildGraph(filepaths) {
    const queue = [...filepaths.map((f) => resolve(f))];
    const visited = new Set();

    while (queue.length > 0) {
      const filepath = queue.shift();

      if (visited.has(filepath)) continue;
      visited.add(filepath);

      const result = await this.analyzeFile(filepath);

      if (!result.error) {
        // Add imports to queue
        const node = this.graph.get(filepath);
        if (node) {
          for (const importPath of node.imports) {
            if (!visited.has(importPath)) {
              queue.push(importPath);
            }
          }
        }
      }
    }

    return this.graph;
  }

  /**
   * Find all files that depend on a given file
   */
  getDependents(filepath) {
    const absolutePath = resolve(filepath);
    const node = this.graph.get(absolutePath);
    return node ? Array.from(node.dependents) : [];
  }

  /**
   * Find all dependencies of a given file
   */
  getDependencies(filepath) {
    const absolutePath = resolve(filepath);
    const node = this.graph.get(absolutePath);
    return node ? Array.from(node.imports) : [];
  }

  /**
   * Find all files that define a symbol
   */
  findSymbolDefinitions(symbol) {
    return this.symbolIndex.has(symbol) ? Array.from(this.symbolIndex.get(symbol)) : [];
  }

  /**
   * Get the impact of changing a file
   */
  getImpactAnalysis(filepath) {
    const absolutePath = resolve(filepath);
    const impacted = new Set();
    const queue = [absolutePath];

    while (queue.length > 0) {
      const current = queue.shift();

      if (impacted.has(current)) continue;
      impacted.add(current);

      const dependents = this.getDependents(current);
      queue.push(...dependents);
    }

    impacted.delete(absolutePath); // Remove self

    return {
      directDependents: this.getDependents(filepath),
      allImpacted: Array.from(impacted),
      impactCount: impacted.size,
    };
  }

  /**
   * Find circular dependencies
   */
  findCircularDependencies() {
    const circles = [];
    const visited = new Set();
    const recursionStack = new Set();

    const dfs = (filepath, path = []) => {
      if (recursionStack.has(filepath)) {
        // Found a cycle
        const cycleStart = path.indexOf(filepath);
        if (cycleStart !== -1) {
          const cycle = path.slice(cycleStart);
          cycle.push(filepath);
          circles.push(cycle);
        }
        return;
      }

      if (visited.has(filepath)) return;

      visited.add(filepath);
      recursionStack.add(filepath);
      path.push(filepath);

      const node = this.graph.get(filepath);
      if (node) {
        for (const dep of node.imports) {
          dfs(dep, [...path]);
        }
      }

      recursionStack.delete(filepath);
    };

    // Start DFS from all nodes
    for (const filepath of this.graph.keys()) {
      if (!visited.has(filepath)) {
        dfs(filepath);
      }
    }

    return circles;
  }

  /**
   * Get statistics about the codebase
   */
  getStatistics() {
    const stats = {
      totalFiles: this.graph.size,
      totalSymbols: this.symbolIndex.size,
      averageDependencies: 0,
      maxDependencies: 0,
      maxDependents: 0,
      circularDependencies: 0,
      orphanedFiles: [],
      hubFiles: [], // Files with many dependents
    };

    let totalDeps = 0;

    for (const [filepath, node] of this.graph) {
      const depCount = node.imports.size;
      const dependentCount = node.dependents.size;

      totalDeps += depCount;
      stats.maxDependencies = Math.max(stats.maxDependencies, depCount);
      stats.maxDependents = Math.max(stats.maxDependents, dependentCount);

      // Find orphaned files (no imports and no dependents)
      if (depCount === 0 && dependentCount === 0) {
        stats.orphanedFiles.push(filepath);
      }

      // Find hub files (many dependents)
      if (dependentCount > 5) {
        stats.hubFiles.push({
          filepath,
          dependentCount,
        });
      }
    }

    stats.averageDependencies =
      stats.totalFiles > 0 ? (totalDeps / stats.totalFiles).toFixed(2) : 0;

    // Count circular dependencies
    const circles = this.findCircularDependencies();
    stats.circularDependencies = circles.length;

    // Sort hub files by dependent count
    stats.hubFiles.sort((a, b) => b.dependentCount - a.dependentCount);

    return stats;
  }

  /**
   * Clear all caches
   */
  clearCache() {
    this.cache.clear();
  }

  /**
   * Export graph as JSON for visualization
   */
  exportGraph() {
    const nodes = [];
    const edges = [];

    for (const [filepath, node] of this.graph) {
      nodes.push({
        id: filepath,
        label: filepath.split('/').pop(),
        imports: node.imports.size,
        exports: node.exports.size,
        dependents: node.dependents.size,
      });

      for (const importPath of node.imports) {
        edges.push({
          source: filepath,
          target: importPath,
          type: 'import',
        });
      }
    }

    return { nodes, edges };
  }
}
