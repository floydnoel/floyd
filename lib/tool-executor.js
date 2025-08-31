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
      let commandBlock = match[1].trim();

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
        this.app.terminal.writeLine(`\n${this.app.terminal.formatDim(`$ cat > ${filename} << 'EOF'`)}`);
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

      // Limit output for large files
      if (content.length > 10000) {
        return `${content.substring(0, 10000)}\n... (truncated)`;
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

      // Limit output
      const lines = result.split('\n');
      if (lines.length > 50) {
        return `${lines.slice(0, 50).join('\n')}\n... (truncated)`;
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

      // Limit output
      const lines = result.split('\n');
      if (lines.length > 100) {
        return `${lines.slice(0, 100).join('\n')}\n... (truncated)`;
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
    const allowedNpmCommands = ['list', 'ls', 'view', 'info', 'outdated', 'search'];

    if (!allowedNpmCommands.includes(subcommand)) {
      return `Error: NPM command '${subcommand}' is not allowed. Use one of: ${allowedNpmCommands.join(', ')}`;
    }

    try {
      return execSync(`npm ${args.join(' ')}`, {
        cwd: this.cwd,
        encoding: 'utf8',
        timeout: 10000, // 10 second timeout for npm commands
      });
    } catch (error) {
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

    // Only allow read-only commands
    const allowedCommands = ['echo', 'which', 'env', 'date', 'whoami', 'hostname', 'uname'];
    const [cmd] = command.split(/\s+/);

    if (!allowedCommands.includes(cmd)) {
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
