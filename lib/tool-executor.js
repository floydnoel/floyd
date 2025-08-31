/**
 * Execute tools requested by the AI
 */

import { execSync } from 'child_process';
import { readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { resolve } from 'path';

export class ToolExecutor {
  constructor(app) {
    this.app = app;
    this.cwd = process.cwd();
  }

  /**
   * Parse and execute tool calls from AI response
   */
  async parseAndExecute(response) {
    // Look for tool call patterns in the response
    const toolPattern = /```(?:bash|shell|sh|cmd)\n(.*?)\n```/gs;
    const matches = [...response.matchAll(toolPattern)];

    if (matches.length === 0) {
      return null;
    }

    const results = [];

    for (const match of matches) {
      const commandBlock = match[1].trim();

      // Skip empty commands or obvious non-commands
      if (!commandBlock || commandBlock.includes('...') || commandBlock.startsWith('#')) {
        continue;
      }

      // Check if this is a heredoc (multi-line file write)
      const heredocPattern = /^cat\s*>\s*([^\s]+)\s*<<\s*['"]?(\w+)['"]?\n([\s\S]*?)\n\2$/;
      const heredocMatch = commandBlock.match(heredocPattern);

      if (heredocMatch) {
        const [, filename, , content] = heredocMatch;

        // Show what we're doing
        this.app.terminal.writeLine(
          `\n${this.app.terminal.formatDim(`$ cat > ${filename} << 'EOF'`)}`
        );
        this.app.terminal.writeLine(this.app.terminal.formatDim('(file content)'));

        // Ask for confirmation
        const confirm = await this.app.terminal.question(
          `Create/overwrite file ${filename}? (y/N): `
        );

        if (confirm.toLowerCase() === 'y') {
          const output = await this.writeFile(filename, content);
          results.push({ command: `cat > ${filename}`, output });
          this.app.terminal.writeLine(output);
        } else {
          results.push({ command: `cat > ${filename}`, output: 'File write cancelled by user' });
        }
      } else {
        // Regular single-line command
        const command = commandBlock.split('\n')[0]; // Take first line for multi-line blocks

        // Show the command to the user
        this.app.terminal.writeLine(`\n${this.app.terminal.formatDim(`$ ${command}`)}`);

        // Ask for confirmation for destructive commands
        if (this.isDestructive(command)) {
          const confirm = await this.app.terminal.question(
            `This command may modify files. Execute? (y/N): `
          );
          if (confirm.toLowerCase() !== 'y') {
            results.push({ command, output: 'Command cancelled by user' });
            continue;
          }
        }

        // Execute the command
        const output = await this.executeCommand(command);
        results.push({ command, output });

        // Display the output
        this.app.terminal.writeLine(output);
      }
    }

    return results;
  }

  /**
   * Execute a single command
   */
  async executeCommand(command) {
    try {
      // Parse the command to determine which tool to use
      const [cmd, ...args] = command.split(/\s+/);

      // Handle special built-in commands
      switch (cmd) {
        case 'ls':
          return this.executeLs(args);
        case 'cat':
          return this.executeCat(args);
        case 'pwd':
          return this.cwd;
        case 'cd':
          return this.executeCd(args);
        case 'grep':
          return this.executeGrep(args);
        case 'find':
          return this.executeFind(args);
        case 'tree':
          return this.executeTree(args);
        case 'git':
          return this.executeGit(args);
        case 'npm':
          return this.executeNpm(args);
        default:
          // For other commands, use execSync with safety checks
          return this.executeGeneric(command);
      }
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute ls command
   */
  executeLs(args) {
    const path = args[0] || '.';
    try {
      const options = args.includes('-la') || args.includes('-l') ? '-la' : '-1';
      return execSync(`ls ${options} ${path}`, {
        cwd: this.cwd,
        encoding: 'utf8',
      });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute cat command
   */
  async executeCat(args) {
    const file = args[0];
    if (!file) {
      return 'Error: No file specified';
    }

    try {
      const path = resolve(this.cwd, file);
      const content = await readFile(path, 'utf8');

      // Limit output for large files (64KB)
      if (content.length > 65536) {
        return `${content.substring(0, 65536)}\n... (truncated)`;
      }

      return content;
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute cd command
   */
  executeCd(args) {
    const path = args[0];
    if (!path) {
      this.cwd = process.env.HOME || '/';
      return `Changed directory to ${this.cwd}`;
    }

    try {
      const newPath = resolve(this.cwd, path);
      if (!existsSync(newPath)) {
        return `Error: Directory not found: ${path}`;
      }

      this.cwd = newPath;
      return `Changed directory to ${this.cwd}`;
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute grep command
   */
  executeGrep(args) {
    try {
      const pattern = args[0];
      const files = args.slice(1).join(' ') || '.';

      const result = execSync(`grep -r "${pattern}" ${files}`, {
        cwd: this.cwd,
        encoding: 'utf8',
      });

      // Limit output to 64KB
      if (result.length > 65536) {
        return `${result.substring(0, 65536)}\n... (truncated)`;
      }

      return result;
    } catch (error) {
      // Grep returns error code if no matches found
      if (error.status === 1) {
        return 'No matches found';
      }
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute find command
   */
  executeFind(args) {
    try {
      const path = args[0] || '.';
      const options = args.slice(1).join(' ');

      const result = execSync(`find ${path} ${options}`, {
        cwd: this.cwd,
        encoding: 'utf8',
      });

      // Limit output to 64KB
      if (result.length > 65536) {
        return `${result.substring(0, 65536)}\n... (truncated)`;
      }

      return result;
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute tree command
   */
  executeTree(args) {
    const path = args[0] || '.';
    try {
      // Try tree command first
      return execSync(`tree ${path} -L 3`, {
        cwd: this.cwd,
        encoding: 'utf8',
      });
    } catch {
      // Fallback to find if tree is not installed
      try {
        return execSync(
          `find ${path} -maxdepth 3 -print | sed -e 's;[^/]*/;|____;g;s;____|; |;g'`,
          {
            cwd: this.cwd,
            encoding: 'utf8',
          }
        );
      } catch (error) {
        return `Error: ${error.message}`;
      }
    }
  }

  /**
   * Execute git commands
   */
  executeGit(args) {
    const subcommand = args[0];
    const allowedGitCommands = ['status', 'diff', 'log', 'branch', 'remote', 'show', 'ls-files'];

    if (!allowedGitCommands.includes(subcommand)) {
      return `Error: Git command '${subcommand}' is not allowed. Use one of: ${allowedGitCommands.join(', ')}`;
    }

    try {
      return execSync(`git ${args.join(' ')}`, {
        cwd: this.cwd,
        encoding: 'utf8',
      });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute npm commands
   */
  executeNpm(args) {
    const subcommand = args[0];
    // Allow essential npm commands including run for scripts
    const allowedNpmCommands = [
      'list',
      'ls',
      'view',
      'info',
      'outdated',
      'search',
      'run',
      'test',
      'start',
      'build',
      'lint',
      'format',
    ];

    // Allow npm run commands for common scripts
    if (subcommand === 'run') {
      const script = args[1];
      const safeScripts = [
        'lint',
        'lint:fix',
        'test',
        'test:watch',
        'build',
        'start',
        'format',
        'format:check',
        'typecheck',
        'type-check',
        'check',
      ];

      if (!script || !safeScripts.includes(script)) {
        return `Error: npm run ${script} is not allowed. Allowed scripts: ${safeScripts.join(', ')}`;
      }
    } else if (!allowedNpmCommands.includes(subcommand)) {
      return `Error: NPM command '${subcommand}' is not allowed. Use one of: ${allowedNpmCommands.join(', ')}`;
    }

    try {
      // Use stdio: 'pipe' to capture both stdout and stderr
      const result = execSync(`npm ${args.join(' ')} 2>&1`, {
        cwd: this.cwd,
        encoding: 'utf8',
        timeout: 30000, // 30 second timeout for npm commands (lint can be slow)
        shell: true, // Needed for 2>&1 redirection
      });

      // Limit output for very long results (64KB)
      if (result.length > 65536) {
        return `${result.substring(0, 65536)}\n... (output truncated)`;
      }
      return result;
    } catch (error) {
      // npm commands often return non-zero exit codes for lint errors
      // We should still return the output in those cases

      // Try to get stdout+stderr from the error
      if (error.stdout) {
        // Check if output is truncated (64KB limit)
        if (error.stdout.length > 65536) {
          return `${error.stdout.substring(0, 65536)}\n... (output truncated)`;
        }
        return error.stdout;
      }

      // Fallback to output array if available
      if (error.output && Array.isArray(error.output)) {
        const output = error.output.filter((o) => o).join('');
        if (output.length > 65536) {
          return `${output.substring(0, 65536)}\n... (output truncated)`;
        }
        return output;
      }

      // Last resort - return error message
      return `Error: ${error.message}`;
    }
  }

  /**
   * Execute generic commands with safety checks
   */
  executeGeneric(command) {
    // Block dangerous commands
    const dangerousPatterns = [
      /rm\s+-rf\s+\//, // rm -rf /
      />\s*\/dev\/sd/, // Writing to disk devices
      /dd\s+/, // dd command
      /mkfs/, // Format commands
      /:()\s*{/, // Fork bombs
    ];

    for (const pattern of dangerousPatterns) {
      if (pattern.test(command)) {
        return 'Error: This command is potentially dangerous and has been blocked';
      }
    }

    // Allow safe commands
    const allowedCommands = [
      'echo',
      'which',
      'env',
      'date',
      'whoami',
      'hostname',
      'uname',
      'node',
      'npx',
      'eslint',
      'prettier',
      'tsc',
      'jest',
      'vitest',
    ];
    const [cmd] = command.split(/\s+/);

    // Special handling for npx commands
    if (cmd === 'npx') {
      const npxCmd = command.split(/\s+/)[1];
      const allowedNpxCommands = ['eslint', 'prettier', 'tsc', 'jest', 'vitest'];
      if (!allowedNpxCommands.includes(npxCmd)) {
        return `Error: npx ${npxCmd} is not allowed. Allowed: ${allowedNpxCommands.join(', ')}`;
      }
    } else if (!allowedCommands.includes(cmd)) {
      return `Error: Command '${cmd}' is not allowed. Use built-in tools or one of: ${allowedCommands.join(', ')}`;
    }

    try {
      return execSync(command, {
        cwd: this.cwd,
        encoding: 'utf8',
        timeout: 5000, // 5 second timeout
      });
    } catch (error) {
      return `Error: ${error.message}`;
    }
  }

  /**
   * Write content to a file
   */
  async writeFile(filename, content) {
    try {
      const path = resolve(this.cwd, filename);
      await writeFile(path, content, 'utf8');
      return `Successfully wrote ${content.split('\n').length} lines to ${filename}`;
    } catch (error) {
      return `Error writing file: ${error.message}`;
    }
  }

  /**
   * Check if a command is potentially destructive
   */
  isDestructive(command) {
    const destructivePatterns = [
      /\brm\b/,
      /\bmv\b/,
      /\bcp\b/,
      /\b>\s*\S+/, // Output redirection
      /\b>>\s*\S+/, // Append redirection
    ];

    return destructivePatterns.some((pattern) => pattern.test(command));
  }
}
