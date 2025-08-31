/**
 * Scan repository and generate LLM-friendly documentation
 */

import { execSync } from 'child_process';
import { readFile, stat, writeFile } from 'fs/promises';
import { existsSync, readdirSync } from 'fs';
import { join } from 'path';

export class RepoScanner {
  constructor(app) {
    this.app = app;
    this.cwd = process.cwd();
  }

  /**
   * Scan the repository and generate AGENTS.md
   */
  async scan() {
    this.app.terminal.writeLine(this.app.terminal.formatDim('Scanning repository...'));

    const info = {
      name: await this.getProjectName(),
      description: await this.getProjectDescription(),
      type: await this.detectProjectType(),
      structure: await this.analyzeStructure(),
      dependencies: await this.getDependencies(),
      scripts: await this.getScripts(),
      gitInfo: await this.getGitInfo(),
      keyFiles: await this.identifyKeyFiles(),
      conventions: await this.detectConventions(),
      testing: await this.getTestingInfo(),
      documentation: await this.getDocumentation(),
    };

    const markdown = this.generateMarkdown(info);
    await this.saveAgentsFile(markdown);

    return info;
  }

  async getProjectName() {
    try {
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        return pkg.name || 'unknown';
      }
      // Fallback to directory name
      return this.cwd.split('/').pop();
    } catch {
      return this.cwd.split('/').pop();
    }
  }

  async getProjectDescription() {
    try {
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        return pkg.description || '';
      }
    } catch {
      // Ignore error - no description available
    }
    return '';
  }

  async detectProjectType() {
    const types = [];

    // Check for various project types
    if (existsSync('package.json')) types.push('Node.js');
    if (existsSync('tsconfig.json')) types.push('TypeScript');
    if (existsSync('requirements.txt') || existsSync('setup.py')) types.push('Python');
    if (existsSync('Cargo.toml')) types.push('Rust');
    if (existsSync('go.mod')) types.push('Go');
    if (existsSync('.github/workflows')) types.push('GitHub Actions');
    if (existsSync('Dockerfile')) types.push('Docker');
    if (existsSync('docker-compose.yml')) types.push('Docker Compose');
    if (existsSync('webpack.config.js')) types.push('Webpack');
    if (existsSync('vite.config.js')) types.push('Vite');
    if (existsSync('.env.example') || existsSync('.env')) types.push('Environment Variables');

    // Check for frameworks
    try {
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        const deps = { ...pkg.dependencies, ...pkg.devDependencies };

        if (deps.react) types.push('React');
        if (deps.vue) types.push('Vue');
        if (deps.angular) types.push('Angular');
        if (deps.svelte) types.push('Svelte');
        if (deps.next) types.push('Next.js');
        if (deps.express) types.push('Express');
        if (deps.fastify) types.push('Fastify');
        if (deps.jest) types.push('Jest');
        if (deps.mocha) types.push('Mocha');
        if (deps.vitest) types.push('Vitest');
      }
    } catch {
      // Ignore error - no frameworks detected
    }

    return types;
  }

  async analyzeStructure() {
    const structure = {
      directories: [],
      mainFiles: [],
      entryPoints: [],
    };

    try {
      // Get top-level directories
      const dirs = execSync(
        'find . -maxdepth 1 -type d -not -path "*/\\.*" -not -path "./node_modules" | head -20',
        {
          encoding: 'utf8',
          cwd: this.cwd,
        }
      )
        .trim()
        .split('\n')
        .filter((d) => d && d !== '.');

      structure.directories = dirs.map((d) => d.replace('./', ''));

      // Identify entry points
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        if (pkg.main) structure.entryPoints.push(pkg.main);
        if (pkg.bin) {
          if (typeof pkg.bin === 'string') {
            structure.entryPoints.push(pkg.bin);
          } else {
            structure.entryPoints.push(...Object.values(pkg.bin));
          }
        }
      }

      // Common entry points
      ['index.js', 'index.ts', 'main.js', 'main.ts', 'app.js', 'app.ts'].forEach((file) => {
        if (existsSync(file) && !structure.entryPoints.includes(file)) {
          structure.entryPoints.push(file);
        }
      });

      // Main source files
      try {
        const findSourceFiles = execSync(
          `find . -type f \\( -name '*.js' -o -name '*.ts' -o -name '*.jsx' -o -name '*.tsx' \\) -not -path '*/node_modules/*' -not -path '*/dist/*' -not -path '*/build/*' | head -10`,
          { encoding: 'utf8', cwd: this.cwd }
        )
          .trim()
          .split('\n')
          .filter((f) => f);

        if (findSourceFiles.length > 0) {
          structure.mainFiles = findSourceFiles.map((f) => f.replace('./', ''));
        }
      } catch {
        // Ignore error - no source files found
      }
    } catch {
      // Ignore errors
    }

    return structure;
  }

  async getDependencies() {
    const deps = {};

    try {
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        deps.runtime = Object.keys(pkg.dependencies || {});
        deps.dev = Object.keys(pkg.devDependencies || {});
        deps.nodeVersion = pkg.engines?.node;
      }
    } catch {
      // Ignore error - no dependencies found
    }

    return deps;
  }

  async getScripts() {
    try {
      if (existsSync('package.json')) {
        const pkg = JSON.parse(await readFile('package.json', 'utf8'));
        return pkg.scripts || {};
      }
    } catch {
      // Ignore error - no scripts found
    }
    return {};
  }

  async getGitInfo() {
    const info = {};

    try {
      // Get current branch
      info.branch = execSync('git branch --show-current', {
        encoding: 'utf8',
        cwd: this.cwd,
      }).trim();

      // Get remote URL
      info.remote = execSync('git remote get-url origin', {
        encoding: 'utf8',
        cwd: this.cwd,
      }).trim();

      // Get last commit
      info.lastCommit = execSync('git log -1 --oneline', {
        encoding: 'utf8',
        cwd: this.cwd,
      }).trim();

      // Count commits
      info.commitCount = parseInt(
        execSync('git rev-list --count HEAD', { encoding: 'utf8', cwd: this.cwd }).trim()
      );
    } catch {
      // Not a git repo or git not available
    }

    return info;
  }

  async identifyKeyFiles() {
    const keyFiles = [];

    // Documentation files
    const docs = [
      'README.md',
      'README.txt',
      'README',
      'CONTRIBUTING.md',
      'CHANGELOG.md',
      'LICENSE',
    ];
    for (const doc of docs) {
      if (existsSync(doc)) {
        keyFiles.push({ path: doc, type: 'documentation' });
      }
    }

    // Configuration files
    const configs = [
      'package.json',
      'tsconfig.json',
      '.eslintrc',
      'eslint.config.js',
      '.prettierrc',
      'webpack.config.js',
      'vite.config.js',
      '.env.example',
    ];
    for (const config of configs) {
      if (existsSync(config)) {
        keyFiles.push({ path: config, type: 'configuration' });
      }
    }

    // Test files
    const testDirs = ['test', 'tests', '__tests__', 'spec'];
    for (const dir of testDirs) {
      if (existsSync(dir)) {
        keyFiles.push({ path: dir, type: 'tests' });
      }
    }

    return keyFiles;
  }

  async detectConventions() {
    const conventions = {
      codeStyle: [],
      fileNaming: null,
      branchStrategy: null,
    };

    // Code style tools
    if (existsSync('.eslintrc') || existsSync('eslint.config.js'))
      conventions.codeStyle.push('ESLint');
    if (existsSync('.prettierrc')) conventions.codeStyle.push('Prettier');
    if (existsSync('.editorconfig')) conventions.codeStyle.push('EditorConfig');
    if (existsSync('tslint.json')) conventions.codeStyle.push('TSLint');

    // Detect file naming convention from existing files
    try {
      const jsFiles = execSync(
        `find . -name '*.js' -not -path '*/node_modules/*' -not -path '*/dist/*' -not -path '*/build/*' | head -50`,
        { encoding: 'utf8', cwd: this.cwd }
      )
        .trim()
        .split('\n')
        .filter((f) => f);

      if (jsFiles.length > 0) {
        const kebabCase = jsFiles.filter((f) => f.includes('-')).length;
        const camelCase = jsFiles.filter((f) => /[a-z][A-Z]/.test(f)).length;

        if (kebabCase > camelCase * 2) {
          conventions.fileNaming = 'kebab-case';
        } else if (camelCase > kebabCase * 2) {
          conventions.fileNaming = 'camelCase';
        }
      }
    } catch {
      // Ignore error - no file naming convention detected
    }

    return conventions;
  }

  async getTestingInfo() {
    const testing = {
      framework: null,
      configFile: null,
      testDir: null,
    };

    // Detect test framework
    if (existsSync('jest.config.js')) {
      testing.framework = 'Jest';
      testing.configFile = 'jest.config.js';
    } else if (existsSync('vitest.config.js')) {
      testing.framework = 'Vitest';
      testing.configFile = 'vitest.config.js';
    } else if (existsSync('.mocharc.json')) {
      testing.framework = 'Mocha';
      testing.configFile = '.mocharc.json';
    }

    // Find test directory
    for (const dir of ['test', 'tests', '__tests__', 'spec']) {
      if (existsSync(dir)) {
        testing.testDir = dir;
        break;
      }
    }

    return testing;
  }

  async getDocumentation() {
    const docs = [];

    try {
      const mdFiles = readdirSync(this.cwd).filter((f) => f.endsWith('.md'));
      for (const file of mdFiles) {
        try {
          const stats = await stat(join(this.cwd, file));
          docs.push({
            file,
            size: stats.size,
            modified: stats.mtime,
          });
        } catch {
          // Ignore error for individual file
        }
      }
    } catch {
      // Ignore error - no documentation files found
    }

    return docs;
  }

  generateMarkdown(info) {
    let md = `# ${info.name} - AI Agent Context\n\n`;
    md += `*This file contains project context for AI assistants. Generated on ${new Date().toISOString()}*\n\n`;

    // Add critical instructions for AI agents about bash execution
    md += `## CRITICAL: How to Execute Commands in fffloyd\n\n`;
    md += `**YOU HAVE DIRECT FILE ACCESS!** When using fffloyd, wrap ALL commands in bash code blocks:\n\n`;
    md += `\`\`\`bash\nls -la\n\`\`\`\n`;
    md += `↑ This ACTUALLY EXECUTES and shows real files!\n\n`;
    md += `\`\`\`bash\ncat package.json\n\`\`\`\n`;
    md += `↑ This ACTUALLY READS the file!\n\n`;
    md += `\`\`\`bash\ncat > newfile.js << 'EOF'\n// Your code here\nEOF\n\`\`\`\n`;
    md += `↑ This ACTUALLY CREATES the file!\n\n`;
    md += `**Every bash block is AUTOMATICALLY EXECUTED. The output is REAL.**\n\n`;

    if (info.description) {
      md += `## Project Description\n${info.description}\n\n`;
    }

    if (info.type.length > 0) {
      md += `## Project Type\n${info.type.join(', ')}\n\n`;
    }

    md += `## Project Structure\n`;
    if (info.structure.directories.length > 0) {
      md += `### Main Directories\n`;
      info.structure.directories.forEach((dir) => {
        md += `- \`${dir}/\`\n`;
      });
      md += '\n';
    }

    if (info.structure.entryPoints.length > 0) {
      md += `### Entry Points\n`;
      info.structure.entryPoints.forEach((file) => {
        md += `- \`${file}\`\n`;
      });
      md += '\n';
    }

    if (info.dependencies.runtime || info.dependencies.dev) {
      md += `## Dependencies\n`;
      if (info.dependencies.runtime?.length > 0) {
        md += `### Runtime Dependencies\n`;
        md += `${info.dependencies.runtime.join(', ')}\n\n`;
      }
      if (info.dependencies.dev?.length > 0) {
        md += `### Dev Dependencies\n`;
        md += `${info.dependencies.dev.join(', ')}\n\n`;
      }
      if (info.dependencies.nodeVersion) {
        md += `### Node Version\n${info.dependencies.nodeVersion}\n\n`;
      }
    }

    if (Object.keys(info.scripts).length > 0) {
      md += `## Available Scripts\n`;
      Object.entries(info.scripts).forEach(([name, command]) => {
        md += `- \`npm run ${name}\`: ${command}\n`;
      });
      md += '\n';
    }

    if (info.gitInfo.branch) {
      md += `## Git Information\n`;
      md += `- Branch: ${info.gitInfo.branch}\n`;
      if (info.gitInfo.remote) md += `- Remote: ${info.gitInfo.remote}\n`;
      if (info.gitInfo.lastCommit) md += `- Last Commit: ${info.gitInfo.lastCommit}\n`;
      if (info.gitInfo.commitCount) md += `- Total Commits: ${info.gitInfo.commitCount}\n`;
      md += '\n';
    }

    if (info.keyFiles.length > 0) {
      md += `## Key Files\n`;
      const byType = {};
      info.keyFiles.forEach((file) => {
        if (!byType[file.type]) byType[file.type] = [];
        byType[file.type].push(file.path);
      });

      Object.entries(byType).forEach(([type, files]) => {
        md += `### ${type.charAt(0).toUpperCase() + type.slice(1)}\n`;
        files.forEach((file) => (md += `- \`${file}\`\n`));
      });
      md += '\n';
    }

    if (info.conventions.codeStyle.length > 0) {
      md += `## Code Conventions\n`;
      md += `- Style Tools: ${info.conventions.codeStyle.join(', ')}\n`;
      if (info.conventions.fileNaming) {
        md += `- File Naming: ${info.conventions.fileNaming}\n`;
      }
      md += '\n';
    }

    if (info.testing.framework) {
      md += `## Testing\n`;
      md += `- Framework: ${info.testing.framework}\n`;
      if (info.testing.configFile) md += `- Config: ${info.testing.configFile}\n`;
      if (info.testing.testDir) md += `- Test Directory: ${info.testing.testDir}\n`;
      md += '\n';
    }

    md += `## AI Assistant Instructions\n\n`;
    md += `When working with this project:\n`;
    md += `1. Follow existing code conventions and style\n`;
    md += `2. Maintain consistency with the project structure\n`;
    md += `3. Use the established testing framework for new tests\n`;
    md += `4. Respect the existing file naming conventions\n`;
    md += `5. Refer to documentation files for project-specific guidelines\n`;

    if (info.scripts.test) {
      md += `6. Run tests with \`npm test\` before committing changes\n`;
    }
    if (info.scripts.lint) {
      md += `7. Run linter with \`npm run lint\` to check code style\n`;
    }
    if (info.scripts.build) {
      md += `8. Build the project with \`npm run build\`\n`;
    }

    return md;
  }

  async saveAgentsFile(content) {
    const filePath = join(this.cwd, 'AGENTS.md');
    await writeFile(filePath, content, 'utf8');
    this.app.terminal.writeLine(
      this.app.terminal.formatSuccess(`✓ Created AGENTS.md with project context`)
    );
  }
}
