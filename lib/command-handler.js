import { execSync } from 'child_process';
import { Config } from './config.js';
import { RepoScanner } from './repo-scanner.js';

export class CommandHandler {
  constructor(app) {
    this.app = app;
    this.commands = this.initializeCommands();
  }

  initializeCommands() {
    return {
      '/help': {
        description: 'Show available commands',
        handler: () => this.showHelp(),
      },
      '/clear': {
        description: 'Clear the screen',
        handler: () => this.clearScreen(),
      },
      '/exit': {
        description: 'Exit fffloyd',
        handler: () => this.exit(),
      },
      '/quit': {
        description: 'Exit fffloyd',
        handler: () => this.exit(),
      },
      '/context': {
        description: 'Show context usage',
        handler: () => this.showContext(),
      },
      '/compact': {
        description: 'Compress conversation history',
        handler: () => this.compactContext(),
      },
      '/undo': {
        description: 'Undo last file operation',
        handler: () => this.undoFileOperation(),
      },
      '/cost': {
        description: 'Show session cost',
        handler: () => this.showCost(),
      },
      '/model': {
        description: 'Switch AI model',
        handler: (args) => this.switchModel(args),
      },
      '/models': {
        description: 'List available models',
        handler: () => this.listModels(),
      },
      '/config': {
        description: 'Update configuration',
        handler: (args) => this.updateConfig(args),
      },
      '/save': {
        description: 'Save conversation',
        handler: (args) => this.saveConversation(args),
      },
      '/load': {
        description: 'Load conversation',
        handler: (args) => this.loadConversation(args),
      },
      '/perf': {
        description: 'Show performance metrics',
        handler: () => this.showPerformance(),
      },
      '/cache': {
        description: 'Manage response cache',
        handler: (args) => this.manageCache(args),
      },
      '/init': {
        description: 'Scan repo and create AGENTS.md context file',
        handler: () => this.initializeRepo(),
      },
      '/copy': {
        description: 'Copy conversation to clipboard (or use "file" to save)',
        handler: (args) => this.copyContext(args),
      },
    };
  }

  async handle(input) {
    const [command, ...args] = input.split(' ');
    const handler = this.commands[command];

    if (handler) {
      return await handler.handler(args.join(' '));
    }

    return { handled: false };
  }

  isCommand(input) {
    return input.startsWith('/');
  }

  async showHelp() {
    const help = [
      '',
      this.app.terminal.formatBold('Available Commands:'),
      '',
      ...Object.entries(this.commands).map(
        ([cmd, info]) => `  ${cmd.padEnd(15)} ${info.description}`
      ),
      '',
      this.app.terminal.formatBold('Natural Language:'),
      '  Just type naturally to interact with AI',
      '  Example: "create a function to validate email addresses"',
      '',
    ].join('\n');

    this.app.terminal.writeLine(help);
    return { handled: true };
  }

  clearScreen() {
    this.app.terminal.clear();
    return { handled: true };
  }

  exit() {
    this.app.terminal.writeLine('\nGoodbye! 👋\n');
    process.exit(0);
  }

  async showContext() {
    const stats = this.app.contextManager.getStats();
    const info = [
      '',
      this.app.terminal.formatBold('Context Usage:'),
      `  Messages: ${stats.messageCount}`,
      `  Tokens: ${stats.currentTokens} / ${stats.maxTokens}`,
      `  Usage: ${stats.usage}%`,
      '',
    ].join('\n');

    this.app.terminal.writeLine(info);
    return { handled: true };
  }

  async compactContext() {
    this.app.contextManager.compress();
    this.app.terminal.writeLine(this.app.terminal.formatSuccess('Context compressed'));
    return { handled: true };
  }

  async undoFileOperation() {
    const result = await this.app.fileHandler.undo();
    if (result.success) {
      this.app.terminal.writeLine(this.app.terminal.formatSuccess('Last operation undone'));
    } else {
      this.app.terminal.writeLine(this.app.terminal.formatError(result.error));
    }
    return { handled: true };
  }

  async showCost() {
    const config = await Config.load();
    const sessionCost = this.app.sessionCost || 0;
    const totalCost = config.stats.totalCost || 0;

    const info = [
      '',
      this.app.terminal.formatBold('Cost Tracking:'),
      `  Session: $${sessionCost.toFixed(4)}`,
      `  Total: $${totalCost.toFixed(4)}`,
      `  Model: ${this.app.aiHandler.model}`,
      '',
    ].join('\n');

    this.app.terminal.writeLine(info);
    return { handled: true };
  }

  async switchModel(modelName) {
    if (!modelName) {
      return this.listModels();
    }

    this.app.aiHandler.model = modelName;
    const config = await Config.load();
    config.defaultModel = modelName;
    await Config.save(config);

    this.app.terminal.writeLine(this.app.terminal.formatSuccess(`Switched to model: ${modelName}`));

    // Warn about potentially unreliable models
    const unreliableModels = ['deepseek', 'mistral-7b', 'neural-chat', 'mythomax'];
    if (unreliableModels.some((model) => modelName.toLowerCase().includes(model))) {
      this.app.terminal.writeLine(
        this.app.terminal.formatWarning(
          '\nNote: This model may produce less reliable results. Consider using claude-3.5-sonnet or gpt-4-turbo for best results.'
        )
      );
    }

    return { handled: true };
  }

  async listModels() {
    try {
      const models = await this.app.aiHandler.getModels();
      const popularModels = models.slice(0, 20);

      const list = [
        '',
        this.app.terminal.formatBold('Available Models:'),
        '',
        ...popularModels.map((m) => `  • ${m.id}`),
        '',
        `  ... and ${models.length - 20} more`,
        '',
        'Use /model <model-id> to switch',
        '',
      ].join('\n');

      this.app.terminal.writeLine(list);
    } catch {
      this.app.terminal.writeLine(this.app.terminal.formatError('Failed to fetch models'));
    }
    return { handled: true };
  }

  maskApiKey(key) {
    if (!key || key.length < 15) return key;
    // Show first 7 chars (sk-or-xx) and last 4 chars
    const firstChars = key.substring(0, 7);
    const lastChars = key.substring(key.length - 4);
    const maskedMiddle = '•'.repeat(Math.min(20, key.length - 11));
    return `${firstChars}${maskedMiddle}${lastChars}`;
  }

  async updateConfig(args) {
    if (args === 'apikey') {
      const apiKey = await this.app.terminal.question('Enter new API key: ', { masked: true });
      if (!apiKey || !apiKey.startsWith('sk-or-')) {
        this.app.terminal.writeLine(
          this.app.terminal.formatError("Invalid API key format. It should start with 'sk-or-'")
        );
        return { handled: true };
      }
      const config = await Config.load();
      config.apiKey = apiKey;
      await Config.save(config);
      this.app.aiHandler.apiKey = apiKey;
      const maskedKey = this.maskApiKey(apiKey);
      this.app.terminal.writeLine(
        this.app.terminal.formatSuccess(`✓ API key updated: ${maskedKey}`)
      );
    } else if (args === '--reset') {
      const confirm = await this.app.terminal.question('Reset all settings? (y/N): ');
      if (confirm.toLowerCase() === 'y') {
        const defaultConfig = await Config.getDefault();
        await Config.save(defaultConfig);
        this.app.terminal.writeLine(this.app.terminal.formatSuccess('Configuration reset'));
      }
    } else {
      this.app.terminal.writeLine('Usage: /config apikey | --reset');
    }
    return { handled: true };
  }

  async saveConversation(filename) {
    const file = filename || `fffloyd-conversation-${Date.now()}.json`;
    const data = this.app.contextManager.export();
    const result = await this.app.fileHandler.write(file, data);

    if (result.success) {
      this.app.terminal.writeLine(this.app.terminal.formatSuccess(`Conversation saved to ${file}`));
    } else {
      this.app.terminal.writeLine(this.app.terminal.formatError(result.error));
    }
    return { handled: true };
  }

  async loadConversation(filename) {
    if (!filename) {
      this.app.terminal.writeLine('Usage: /load <filename>');
      return { handled: true };
    }

    const result = await this.app.fileHandler.read(filename);
    if (result.success) {
      if (this.app.contextManager.import(result.content)) {
        this.app.terminal.writeLine(this.app.terminal.formatSuccess('Conversation loaded'));
      } else {
        this.app.terminal.writeLine(this.app.terminal.formatError('Invalid conversation file'));
      }
    } else {
      this.app.terminal.writeLine(this.app.terminal.formatError(result.error));
    }
    return { handled: true };
  }

  async showPerformance() {
    const metrics = this.app.performanceMonitor.formatMetrics();
    this.app.terminal.writeLine(`\n${metrics}\n`);
    return { handled: true };
  }

  async manageCache(args) {
    if (args === 'clear') {
      await this.app.aiHandler.cache.clear();
      this.app.terminal.writeLine(this.app.terminal.formatSuccess('Cache cleared'));
    } else if (args === 'stats') {
      const stats = this.app.aiHandler.cache.formatStats();
      this.app.terminal.writeLine(`\n${stats}\n`);
    } else {
      this.app.terminal.writeLine('Usage: /cache [stats|clear]');
    }
    return { handled: true };
  }

  async initializeRepo() {
    try {
      const scanner = new RepoScanner(this.app);
      const info = await scanner.scan();

      this.app.terminal.writeLine(this.app.terminal.formatDim(`\nProject: ${info.name}`));
      if (info.type.length > 0) {
        this.app.terminal.writeLine(this.app.terminal.formatDim(`Type: ${info.type.join(', ')}`));
      }
      if (info.gitInfo.branch) {
        this.app.terminal.writeLine(this.app.terminal.formatDim(`Branch: ${info.gitInfo.branch}`));
      }

      this.app.terminal.writeLine(
        this.app.terminal.formatSuccess('\n✓ Repository context saved to AGENTS.md')
      );
      this.app.terminal.writeLine(
        this.app.terminal.formatDim('This file will be automatically included in AI conversations.')
      );

      // Load the AGENTS.md into context if it exists
      await this.app.contextManager.loadAgentsContext();
    } catch (error) {
      this.app.terminal.writeLine(
        this.app.terminal.formatError(`Failed to scan repository: ${error.message}`)
      );
    }
    return { handled: true };
  }

  async copyContext(args) {
    try {
      // Get all messages from the context
      const messages = this.app.contextManager.getMessages();

      // Format the conversation in a readable way
      let formattedContext = '=== fffloyd Conversation Context ===\n\n';

      // Add session info
      const config = await Config.load();
      formattedContext += `Model: ${config.defaultModel}\n`;
      formattedContext += `Date: ${new Date().toISOString()}\n`;
      formattedContext += `Messages: ${messages.length}\n`;
      formattedContext += '\n---\n\n';

      // Format each message
      messages.forEach((msg, index) => {
        const role = msg.role.charAt(0).toUpperCase() + msg.role.slice(1);
        formattedContext += `[${index + 1}] ${role}:\n`;

        // Truncate very long messages (like AGENTS.md) to keep it manageable
        if (msg.content.length > 5000 && msg.content.includes('AI Agent Context')) {
          formattedContext += '[Project context from AGENTS.md - truncated]\n';
        } else {
          formattedContext += `${msg.content}\n`;
        }
        formattedContext += '\n---\n\n';
      });

      // Add token usage stats
      const stats = this.app.contextManager.getStats();
      formattedContext += `\nToken Usage: ${stats.currentTokens}/${stats.maxTokens} (${stats.usage}%)\n`;

      // If args is "file", save to file instead
      if (args === 'file') {
        const filename = `fffloyd-context-${Date.now()}.txt`;
        const { writeFile } = await import('fs/promises');
        await writeFile(filename, formattedContext, 'utf8');

        this.app.terminal.writeLine(
          this.app.terminal.formatSuccess(
            `✓ Saved ${messages.length} messages (${(formattedContext.length / 1024).toFixed(1)} KB) to ${filename}`
          )
        );
        return { handled: true };
      }

      // Copy to clipboard based on platform
      const platform = process.platform;

      if (platform === 'darwin') {
        // macOS
        execSync('pbcopy', { input: formattedContext });
      } else if (platform === 'linux') {
        // Linux - try xclip first, then xsel
        try {
          execSync('xclip -selection clipboard', { input: formattedContext });
        } catch {
          try {
            execSync('xsel --clipboard --input', { input: formattedContext });
          } catch {
            this.app.terminal.writeLine(
              this.app.terminal.formatError('Clipboard tools not found. Install xclip or xsel.')
            );
            return { handled: true };
          }
        }
      } else if (platform === 'win32') {
        // Windows
        execSync('clip', { input: formattedContext });
      } else {
        this.app.terminal.writeLine(
          this.app.terminal.formatError('Clipboard not supported on this platform')
        );
        return { handled: true };
      }

      // Show success message with stats
      this.app.terminal.writeLine(
        this.app.terminal.formatSuccess(
          `✓ Copied ${messages.length} messages (${(formattedContext.length / 1024).toFixed(1)} KB) to clipboard`
        )
      );

      this.app.terminal.writeLine(
        this.app.terminal.formatDim('Paste into another chat or save for reference')
      );
    } catch (error) {
      this.app.terminal.writeLine(
        this.app.terminal.formatError(`Failed to copy context: ${error.message}`)
      );
    }

    return { handled: true };
  }
}
