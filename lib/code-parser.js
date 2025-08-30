/**
 * Code understanding and parsing utilities
 * Provides basic AST parsing and symbol extraction without external dependencies
 */

export class CodeParser {
  constructor() {
    // Regular expressions for basic symbol extraction
    this.patterns = {
      // JavaScript/TypeScript patterns
      jsFunction: /(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(/g,
      jsArrowFunction: /(?:export\s+)?(?:const|let|var)\s+(\w+)\s*=\s*(?:async\s+)?\([^)]*\)\s*=>/g,
      jsClass: /(?:export\s+)?(?:default\s+)?class\s+(\w+)(?:\s+extends\s+\w+)?/g,
      jsMethod: /(?:async\s+)?(\w+)\s*\([^)]*\)\s*{/g,
      jsImport: /import\s+(?:{[^}]+}|\*\s+as\s+\w+|\w+)\s+from\s+['"]([^'"]+)['"]/g,
      jsExport: /export\s+(?:{[^}]+}|\*)\s+from\s+['"]([^'"]+)['"]/g,

      // Variable declarations
      jsVariable: /(?:export\s+)?(?:const|let|var)\s+(\w+)(?:\s*[=:,;])/g,

      // TypeScript specific
      tsInterface: /(?:export\s+)?interface\s+(\w+)/g,
      tsType: /(?:export\s+)?type\s+(\w+)\s*=/g,
      tsEnum: /(?:export\s+)?enum\s+(\w+)/g,
    };

    // File extension to language mapping
    this.languageMap = {
      '.js': 'javascript',
      '.jsx': 'javascript',
      '.ts': 'typescript',
      '.tsx': 'typescript',
      '.mjs': 'javascript',
      '.cjs': 'javascript',
      '.json': 'json',
      '.md': 'markdown',
      '.py': 'python',
      '.rb': 'ruby',
      '.go': 'go',
      '.rs': 'rust',
      '.java': 'java',
      '.c': 'c',
      '.cpp': 'cpp',
      '.h': 'c',
      '.hpp': 'cpp',
      '.css': 'css',
      '.scss': 'scss',
      '.html': 'html',
      '.xml': 'xml',
      '.yaml': 'yaml',
      '.yml': 'yaml',
    };
  }

  /**
   * Parse a file and extract symbols
   */
  parse(content, filepath = '') {
    const ext = this.getFileExtension(filepath);
    const language = this.languageMap[ext] || 'unknown';

    const result = {
      language,
      filepath,
      symbols: {
        functions: [],
        classes: [],
        methods: [],
        variables: [],
        interfaces: [],
        types: [],
        enums: [],
        imports: [],
        exports: [],
      },
      stats: {
        lines: 0,
        characters: 0,
        complexity: 0,
      },
    };

    // Calculate basic stats
    const lines = content.split('\n');
    result.stats.lines = lines.length;
    result.stats.characters = content.length;

    // Extract symbols based on language
    if (language === 'javascript' || language === 'typescript') {
      this.parseJavaScript(content, result);
    } else if (language === 'python') {
      this.parsePython(content, result);
    } else if (language === 'json') {
      this.parseJSON(content, result);
    }

    // Calculate complexity (simplified cyclomatic complexity)
    result.stats.complexity = this.calculateComplexity(content);

    return result;
  }

  /**
   * Parse JavaScript/TypeScript code
   */
  parseJavaScript(content, result) {
    // Remove comments to avoid false positives
    const cleanContent = this.removeComments(content);

    // Extract functions
    let match;
    this.patterns.jsFunction.lastIndex = 0;
    while ((match = this.patterns.jsFunction.exec(cleanContent)) !== null) {
      if (!result.symbols.functions.includes(match[1])) {
        result.symbols.functions.push(match[1]);
      }
    }

    // Extract arrow functions
    this.patterns.jsArrowFunction.lastIndex = 0;
    while ((match = this.patterns.jsArrowFunction.exec(cleanContent)) !== null) {
      if (!result.symbols.functions.includes(match[1])) {
        result.symbols.functions.push(match[1]);
      }
    }

    // Extract classes
    this.patterns.jsClass.lastIndex = 0;
    while ((match = this.patterns.jsClass.exec(cleanContent)) !== null) {
      if (!result.symbols.classes.includes(match[1])) {
        result.symbols.classes.push(match[1]);
      }
    }

    // Extract methods (inside classes)
    const classBlocks = this.extractClassBlocks(cleanContent);
    classBlocks.forEach((block) => {
      this.patterns.jsMethod.lastIndex = 0;
      while ((match = this.patterns.jsMethod.exec(block)) !== null) {
        const methodName = match[1];
        if (methodName !== 'constructor' && !result.symbols.methods.includes(methodName)) {
          result.symbols.methods.push(methodName);
        }
      }
    });

    // Extract imports
    this.patterns.jsImport.lastIndex = 0;
    while ((match = this.patterns.jsImport.exec(content)) !== null) {
      if (!result.symbols.imports.includes(match[1])) {
        result.symbols.imports.push(match[1]);
      }
    }

    // Extract exports
    this.patterns.jsExport.lastIndex = 0;
    while ((match = this.patterns.jsExport.exec(content)) !== null) {
      if (!result.symbols.exports.includes(match[1])) {
        result.symbols.exports.push(match[1]);
      }
    }

    // Extract variables (excluding those already captured as functions)
    this.patterns.jsVariable.lastIndex = 0;
    while ((match = this.patterns.jsVariable.exec(cleanContent)) !== null) {
      if (
        !result.symbols.functions.includes(match[1]) &&
        !result.symbols.variables.includes(match[1])
      ) {
        result.symbols.variables.push(match[1]);
      }
    }

    // TypeScript specific
    if (result.language === 'typescript') {
      // Extract interfaces
      this.patterns.tsInterface.lastIndex = 0;
      while ((match = this.patterns.tsInterface.exec(cleanContent)) !== null) {
        if (!result.symbols.interfaces.includes(match[1])) {
          result.symbols.interfaces.push(match[1]);
        }
      }

      // Extract types
      this.patterns.tsType.lastIndex = 0;
      while ((match = this.patterns.tsType.exec(cleanContent)) !== null) {
        if (!result.symbols.types.includes(match[1])) {
          result.symbols.types.push(match[1]);
        }
      }

      // Extract enums
      this.patterns.tsEnum.lastIndex = 0;
      while ((match = this.patterns.tsEnum.exec(cleanContent)) !== null) {
        if (!result.symbols.enums.includes(match[1])) {
          result.symbols.enums.push(match[1]);
        }
      }
    }
  }

  /**
   * Parse Python code
   */
  parsePython(content, result) {
    const lines = content.split('\n');

    lines.forEach((line, _index) => {
      // Functions
      const funcMatch = line.match(/^\s*def\s+(\w+)\s*\(/);
      if (funcMatch && !result.symbols.functions.includes(funcMatch[1])) {
        result.symbols.functions.push(funcMatch[1]);
      }

      // Classes
      const classMatch = line.match(/^\s*class\s+(\w+)(?:\(|:)/);
      if (classMatch && !result.symbols.classes.includes(classMatch[1])) {
        result.symbols.classes.push(classMatch[1]);
      }

      // Methods (functions inside classes)
      const methodMatch = line.match(/^\s{4,}def\s+(\w+)\s*\(/);
      if (
        methodMatch &&
        methodMatch[1] !== '__init__' &&
        !result.symbols.methods.includes(methodMatch[1])
      ) {
        result.symbols.methods.push(methodMatch[1]);
      }

      // Imports
      const importMatch = line.match(/^\s*(?:from\s+(\S+)\s+)?import\s+/);
      if (importMatch && importMatch[1] && !result.symbols.imports.includes(importMatch[1])) {
        result.symbols.imports.push(importMatch[1]);
      }
    });
  }

  /**
   * Parse JSON structure
   */
  parseJSON(content, result) {
    try {
      const json = JSON.parse(content);
      result.symbols.variables = Object.keys(json);
      result.stats.complexity = this.getJSONDepth(json);
    } catch {
      // Invalid JSON
      result.symbols.variables = [];
    }
  }

  /**
   * Extract class blocks from JavaScript/TypeScript
   */
  extractClassBlocks(content) {
    const blocks = [];
    const classRegex = /class\s+\w+[^{]*{/g;
    let match;

    while ((match = classRegex.exec(content)) !== null) {
      const start = match.index + match[0].length;
      const block = this.extractBlock(content, start);
      if (block) {
        blocks.push(block);
      }
    }

    return blocks;
  }

  /**
   * Extract a block of code between braces
   */
  extractBlock(content, start) {
    let depth = 1;
    let i = start;
    let block = '';

    while (i < content.length && depth > 0) {
      const char = content[i];
      if (char === '{') depth++;
      else if (char === '}') depth--;

      if (depth > 0) {
        block += char;
      }
      i++;
    }

    return block;
  }

  /**
   * Remove comments from code
   */
  removeComments(content) {
    // Remove single-line comments
    content = content.replace(/\/\/.*$/gm, '');

    // Remove multi-line comments
    content = content.replace(/\/\*[\s\S]*?\*\//g, '');

    // Remove JSDoc comments
    content = content.replace(/\/\*\*[\s\S]*?\*\//g, '');

    return content;
  }

  /**
   * Calculate simplified cyclomatic complexity
   */
  calculateComplexity(content) {
    let complexity = 1;

    // Count decision points
    const decisionPoints = [
      /\bif\b/g,
      /\belse\s+if\b/g,
      /\bswitch\b/g,
      /\bcase\b/g,
      /\bfor\b/g,
      /\bwhile\b/g,
      /\bdo\b/g,
      /\bcatch\b/g,
      /\?\s*[^:]+:/g, // ternary operator
      /&&/g,
      /\|\|/g,
    ];

    decisionPoints.forEach((pattern) => {
      const matches = content.match(pattern);
      if (matches) {
        complexity += matches.length;
      }
    });

    return complexity;
  }

  /**
   * Get JSON depth
   */
  getJSONDepth(obj, currentDepth = 0) {
    if (typeof obj !== 'object' || obj === null) {
      return currentDepth;
    }

    let maxDepth = currentDepth;

    for (const key in obj) {
      const depth = this.getJSONDepth(obj[key], currentDepth + 1);
      maxDepth = Math.max(maxDepth, depth);
    }

    return maxDepth;
  }

  /**
   * Get file extension
   */
  getFileExtension(filepath) {
    const lastDot = filepath.lastIndexOf('.');
    return lastDot > 0 ? filepath.slice(lastDot) : '';
  }

  /**
   * Find references to a symbol
   */
  findReferences(content, symbol) {
    const references = [];
    const lines = content.split('\n');

    lines.forEach((line, index) => {
      // Create a regex that matches the symbol as a whole word
      const regex = new RegExp(`\\b${symbol}\\b`);
      if (regex.test(line)) {
        references.push({
          line: index + 1,
          column: line.indexOf(symbol) + 1,
          text: line.trim(),
        });
      }
    });

    return references;
  }

  /**
   * Get a summary of the parsed code
   */
  getSummary(parseResult) {
    const { symbols, stats, language } = parseResult;

    const summary = [`Language: ${language}`];

    if (stats.lines > 0) {
      summary.push(`Lines: ${stats.lines}`);
    }

    if (symbols.functions.length > 0) {
      summary.push(`Functions: ${symbols.functions.length}`);
    }

    if (symbols.classes.length > 0) {
      summary.push(`Classes: ${symbols.classes.length}`);
    }

    if (symbols.methods.length > 0) {
      summary.push(`Methods: ${symbols.methods.length}`);
    }

    if (symbols.interfaces.length > 0) {
      summary.push(`Interfaces: ${symbols.interfaces.length}`);
    }

    if (stats.complexity > 10) {
      summary.push(`Complexity: ${stats.complexity} (high)`);
    } else if (stats.complexity > 5) {
      summary.push(`Complexity: ${stats.complexity} (moderate)`);
    }

    return summary.join(', ');
  }
}
