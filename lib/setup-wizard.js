import { Terminal } from './terminal.js';
import { Config } from './config.js';
import { AIHandler } from './ai-handler.js';

export class SetupWizard {
  constructor() {
    this.terminal = new Terminal();
  }

  async run() {
    this.terminal.clear();
    this.showWelcome();

    const config = await Config.getDefault();

    // Get API key
    config.apiKey = await this.getApiKey();

    // Select model
    config.defaultModel = await this.selectModel(config.apiKey);

    // Optional settings
    await this.configureSettings(config);

    // Save configuration
    await Config.save(config);

    this.showComplete();
    return config;
  }

  showWelcome() {
    this.terminal.writeLine(`\n${this.terminal.formatBold('Welcome to fffloyd! 🚀')}`);
    this.terminal.writeLine('Your AI-powered coding assistant.\n');
    this.terminal.writeLine('I notice this is your first time using fffloyd.');
    this.terminal.writeLine("Let's get you set up in under a minute.\n");
  }

  async getApiKey() {
    this.terminal.writeLine(`${'═'.repeat(60)}\n`);
    this.terminal.writeLine("To use fffloyd, you'll need an OpenRouter API key.");
    this.terminal.writeLine('This gives you access to 100+ AI models including:');
    this.terminal.writeLine('• Claude 3.5 Sonnet');
    this.terminal.writeLine('• GPT-4 Turbo');
    this.terminal.writeLine('• Gemini Pro 1.5');
    this.terminal.writeLine('• Llama 3.1');
    this.terminal.writeLine('• And many more...\n');
    this.terminal.writeLine(`${'═'.repeat(60)}\n`);

    const hasKey = await this.terminal.question('Do you have an OpenRouter API key? (y/n): ');

    if (hasKey.toLowerCase() !== 'y') {
      this.terminal.writeLine("\nNo problem! Here's how to get one:\n");
      this.terminal.writeLine(
        `1. Open your browser to: ${this.terminal.formatCode('https://openrouter.ai/keys')}`
      );
      this.terminal.writeLine('2. Sign in with Google, GitHub, or email');
      this.terminal.writeLine('3. Create a new API key');
      this.terminal.writeLine("4. Copy the key (starts with 'sk-or-...')\n");
      await this.terminal.question("I'll wait here. Press Enter when you have your key...");
    }

    let apiKey;
    while (!apiKey || !this.validateApiKey(apiKey)) {
      apiKey = await this.terminal.question('\n> Paste your OpenRouter API key: ', {
        masked: true,
      });
      if (!this.validateApiKey(apiKey)) {
        this.terminal.writeLine(
          this.terminal.formatError("Invalid API key format. It should start with 'sk-or-'")
        );
      }
    }

    // Test the API key
    try {
      const handler = new AIHandler({ apiKey });
      await handler.getModels();
      const maskedKey = this.maskApiKey(apiKey);
      this.terminal.writeLine(this.terminal.formatSuccess(`✓ API key validated: ${maskedKey}`));
      this.terminal.writeLine(
        this.terminal.formatDim('Key saved securely in ~/.fffloyd/config.json\n')
      );
    } catch {
      this.terminal.writeLine(
        this.terminal.formatError('Failed to validate API key. Please check and try again.')
      );
      return this.getApiKey();
    }

    return apiKey;
  }

  validateApiKey(key) {
    return key && key.startsWith('sk-or-') && key.length > 20;
  }

  maskApiKey(key) {
    if (!key || key.length < 15) return key;
    // Show first 7 chars (sk-or-xx) and last 4 chars
    const firstChars = key.substring(0, 7);
    const lastChars = key.substring(key.length - 4);
    const maskedMiddle = '•'.repeat(Math.min(20, key.length - 11));
    return `${firstChars}${maskedMiddle}${lastChars}`;
  }

  async selectModel(_apiKey) {
    this.terminal.writeLine("Let's choose your default AI model.");
    this.terminal.writeLine('You can change this anytime with /model.\n');
    this.terminal.writeLine('Popular choices:');

    const models = [
      {
        id: 'anthropic/claude-3.5-sonnet',
        name: 'Claude 3.5 Sonnet',
        desc: 'Best overall, fast ($3/1M tokens)',
      },
      { id: 'openai/gpt-4-turbo', name: 'GPT-4 Turbo', desc: 'Powerful, reliable ($10/1M tokens)' },
      {
        id: 'anthropic/claude-3-opus',
        name: 'Claude 3 Opus',
        desc: 'Most capable ($15/1M tokens)',
      },
      {
        id: 'meta-llama/llama-3.1-70b',
        name: 'Llama 3.1 70B',
        desc: 'Open source, good ($0.70/1M tokens)',
      },
      {
        id: 'google/gemini-pro-1.5',
        name: 'Gemini Pro 1.5',
        desc: 'Long context ($3.50/1M tokens)',
      },
    ];

    models.forEach((model, i) => {
      this.terminal.writeLine(`${i + 1}. ${model.name.padEnd(20)} - ${model.desc}`);
    });

    const choice = await this.terminal.question('\nEnter choice (1-5) or model name [1]: ');
    const index = parseInt(choice) - 1;

    let selectedModel;
    if (!choice || choice === '') {
      selectedModel = models[0].id;
    } else if (index >= 0 && index < models.length) {
      selectedModel = models[index].id;
    } else {
      selectedModel = choice;
    }

    this.terminal.writeLine(
      this.terminal.formatSuccess(`Default model set to: ${selectedModel}\n`)
    );
    return selectedModel;
  }

  async configureSettings(config) {
    this.terminal.writeLine('Almost done! Just a few optional settings:\n');

    const costWarning = await this.terminal.question(
      'Enable cost warnings? (warns when session exceeds $1) [Y/n]: '
    );
    config.settings.costWarnings = costWarning.toLowerCase() !== 'n';

    const showTokens = await this.terminal.question(
      'Show token count after each response? [y/N]: '
    );
    config.settings.showTokenCount = showTokens.toLowerCase() === 'y';

    const theme = await this.terminal.question('Theme (dark/light/auto) [auto]: ');
    config.theme = theme || 'auto';

    this.terminal.writeLine(this.terminal.formatSuccess('Settings saved\n'));
  }

  showComplete() {
    this.terminal.writeLine(`${'═'.repeat(60)}\n`);
    this.terminal.writeLine(this.terminal.formatSuccess('fffloyd is ready to use!\n'));
    this.terminal.writeLine('Quick tips:');
    this.terminal.writeLine('• Just type naturally: "create a React component for user login"');
    this.terminal.writeLine('• Use /help to see available commands');
    this.terminal.writeLine('• Use /context to monitor memory usage');
    this.terminal.writeLine('• Use /model to switch between AI models\n');
    this.terminal.writeLine("Let's start coding! What would you like to build?\n");
  }

  close() {
    this.terminal.close();
  }
}
