# fffloyd CLI - Implementation Guide

## Development Environment

### Prerequisites

- Node.js 24.0.0 or higher
- npm 10.0.0 or higher
- Git for version control
- VS Code or preferred editor

### Project Setup

```bash
# Clone repository
git clone https://github.com/floydnoel/floyd.git
cd fffloyd

# Install minimal dependencies
npm install

# Run development mode
npm run dev

# Run tests
npm test
```

## Code Organization

### Directory Structure

```
fffloyd/
├── bin/
│   └── fffloyd.js         # Executable entry point
├── lib/
│   ├── cli.js            # CLI interface and readline
│   ├── ai.js             # AI provider integration
│   ├── commands.js       # Command processing
│   ├── context.js        # Context management
│   ├── files.js          # File operations
│   ├── terminal.js       # Terminal rendering
│   ├── undo.js           # Undo/redo system
│   └── utils.js          # Utility functions
├── test/
│   ├── cli.test.js       # CLI tests
│   ├── ai.test.js        # AI integration tests
│   └── files.test.js     # File operation tests
├── config/
│   └── default.json      # Default configuration
├── package.json          # Minimal dependencies
└── index.js              # Main entry point
```

## Core Implementation Details

### 1. Entry Point (`index.js`)

```javascript
#!/usr/bin/env node
import { CLI } from './lib/cli.js';
import { Config } from './lib/config.js';
import { Setup } from './lib/setup.js';

async function main() {
  try {
    // Check if first run
    if (!(await Config.exists())) {
      const setup = new Setup();
      await setup.run();
    }

    // Load configuration
    const config = await Config.load();

    // Validate API key
    if (!config.apiKey || config.apiKey.includes('*')) {
      console.error('⚠️  Invalid API key. Run: fffloyd --configure');
      process.exit(1);
    }

    // Start CLI
    const cli = new CLI(config);
    await cli.start();
  } catch (error) {
    console.error('Failed to start fffloyd:', error.message);
    process.exit(1);
  }
}

main();
```

### 2. CLI Interface (`lib/cli.js`)

```javascript
import { createInterface } from 'readline';
import { CommandProcessor } from './commands.js';
import { TerminalRenderer } from './terminal.js';

export class CLI {
  constructor(config) {
    this.config = config;
    this.processor = new CommandProcessor(config);
    this.renderer = new TerminalRenderer();

    this.rl = createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
      prompt: '> ',
      historySize: 10000,
      removeHistoryDuplicates: true,
      completer: this.completer.bind(this),
    });

    this.setupHandlers();
  }

  setupHandlers() {
    this.rl.on('line', async (input) => {
      try {
        await this.processor.process(input);
      } catch (error) {
        this.renderer.error(error.message);
      }
      this.rl.prompt();
    });

    this.rl.on('SIGINT', () => {
      if (this.rl.line.length > 0) {
        this.rl.line = '';
        this.rl.cursor = 0;
        this.rl.prompt();
      } else {
        this.rl.question('Exit? (y/n) ', (answer) => {
          if (answer.match(/^y(es)?$/i)) {
            this.cleanup();
            process.exit(0);
          }
          this.rl.prompt();
        });
      }
    });

    this.rl.on('close', () => {
      this.cleanup();
      process.exit(0);
    });
  }

  completer(line) {
    const commands = ['/help', '/exit', '/clear', '/context', '/compact'];
    const hits = commands.filter((c) => c.startsWith(line));
    return [hits.length ? hits : commands, line];
  }

  async start() {
    this.renderer.welcome();
    this.rl.prompt();
  }

  cleanup() {
    this.renderer.goodbye();
    // Save history, cleanup resources
  }
}
```

### 3. Command Processing (`lib/commands.js`)

```javascript
import { AIHandler } from './ai.js';
import { ContextManager } from './context.js';
import { FileManager } from './files.js';

export class CommandProcessor {
  constructor(config) {
    this.config = config;
    this.ai = new AIHandler(config);
    this.context = new ContextManager();
    this.files = new FileManager();

    this.slashCommands = new Map([
      ['/clear', this.cmdClear.bind(this)],
      ['/context', this.cmdContext.bind(this)],
      ['/compact', this.cmdCompact.bind(this)],
      ['/cost', this.cmdCost.bind(this)],
      ['/undo', this.cmdUndo.bind(this)],
      ['/help', this.cmdHelp.bind(this)],
      ['/exit', this.cmdExit.bind(this)],
    ]);
  }

  async process(input) {
    if (!input.trim()) return;

    // Check for slash commands
    if (input.startsWith('/')) {
      return this.processSlashCommand(input);
    }

    // Check for implicit commands
    if (this.isImplicitCommand(input)) {
      return this.processImplicitCommand(input);
    }

    // Process as natural language
    return this.processNaturalLanguage(input);
  }

  async processSlashCommand(input) {
    const [command, ...args] = input.split(' ');
    const handler = this.slashCommands.get(command);

    if (!handler) {
      throw new Error(`Unknown command: ${command}. Try /help`);
    }

    return handler(args);
  }

  async processNaturalLanguage(input) {
    // Add to context
    this.context.addMessage('user', input);

    // Build prompt with context
    const prompt = this.context.buildPrompt(input);

    // Get AI response
    const response = await this.ai.complete(prompt);

    // Process response
    await this.processAIResponse(response);

    // Update context
    this.context.addMessage('assistant', response);
  }
}
```

### 4. AI Integration (`lib/ai.js`)

```javascript
// Using OpenRouter for access to 100+ models with native fetch
export class AIHandler {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = 'https://openrouter.ai/api/v1';
    this.model = config.model || 'anthropic/claude-3.5-sonnet';
    this.availableModels = [
      'anthropic/claude-3.5-sonnet',
      'anthropic/claude-3-opus',
      'openai/gpt-4-turbo',
      'openai/gpt-4',
      'google/gemini-pro-1.5',
      'meta-llama/llama-3.1-405b',
      'mistralai/mistral-large',
      // ... 100+ more models available
    ];
  }

  async complete(prompt) {
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/floydnoel/fffloyd',
          'X-Title': 'fffloyd CLI',
        },
        body: JSON.stringify({
          model: this.model,
          messages: prompt,
          stream: true,
          max_tokens: 4096,
        }),
      });

      return this.processStream(response.body);
    } catch (error) {
      if (error.status === 429) {
        // Rate limiting - exponential backoff
        await this.delay(1000);
        return this.complete(prompt);
      }
      throw error;
    }
  }

  async processStream(stream) {
    let content = '';
    const reader = stream.getReader();
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value);
      const lines = chunk.split('\n').filter((line) => line.trim());

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') continue;

          try {
            const parsed = JSON.parse(data);
            const delta = parsed.choices?.[0]?.delta?.content;
            if (delta) {
              content += delta;
              process.stdout.write(delta);
            }
          } catch {}
        }
      }
    }

    return content;
  }

  async listModels() {
    const response = await fetch(`${this.baseUrl}/models`);
    const data = await response.json();
    return data.data.map((m) => ({
      id: m.id,
      name: m.name,
      contextLength: m.context_length,
      pricing: m.pricing,
    }));
  }

  switchModel(modelId) {
    if (this.availableModels.includes(modelId)) {
      this.model = modelId;
      return true;
    }
    return false;
  }
}
```

### 5. Context Management (`lib/context.js`)

```javascript
export class ContextManager {
  constructor() {
    this.messages = [];
    this.files = new Map();
    this.symbols = new Map();
    this.maxTokens = 100000;
    this.currentTokens = 0;
  }

  addMessage(role, content) {
    const tokens = this.estimateTokens(content);
    this.messages.push({ role, content, tokens });
    this.currentTokens += tokens;

    // Auto-compress if needed
    if (this.currentTokens > this.maxTokens * 0.8) {
      this.autoCompress();
    }
  }

  buildPrompt(input) {
    // Build context-aware prompt
    const context = {
      files: Array.from(this.files.values()),
      symbols: Array.from(this.symbols.values()),
      history: this.getRecentHistory(),
    };

    return [
      { role: 'system', content: this.getSystemPrompt(context) },
      ...this.messages,
      { role: 'user', content: input },
    ];
  }

  compress(instructions = null) {
    // Intelligent compression algorithm
    const summary = this.summarize(this.messages, instructions);
    this.messages = [{ role: 'system', content: summary }];
    this.currentTokens = this.estimateTokens(summary);
  }

  visualize() {
    // Create visual representation of context usage
    const percentage = (this.currentTokens / this.maxTokens) * 100;
    const blocks = Math.floor(percentage / 2);
    const bar = '█'.repeat(blocks) + '░'.repeat(50 - blocks);

    return {
      bar,
      percentage: percentage.toFixed(1),
      tokens: this.currentTokens,
      maxTokens: this.maxTokens,
    };
  }

  estimateTokens(text) {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }
}
```

### 6. File Operations (`lib/files.js`)

```javascript
import { readFile, writeFile, rename, mkdir } from 'fs/promises';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
import { UndoManager } from './undo.js';

export class FileManager {
  constructor() {
    this.undo = new UndoManager();
    this.openFiles = new Map();
  }

  async read(path) {
    const content = await readFile(path, 'utf8');
    this.openFiles.set(path, content);
    return content;
  }

  async write(path, content) {
    // Create backup for undo
    const backup = this.openFiles.get(path);
    if (backup !== undefined) {
      this.undo.push({
        type: 'file:write',
        path,
        oldContent: backup,
        newContent: content,
      });
    }

    // Atomic write
    const tempPath = `${path}.tmp`;
    await writeFile(tempPath, content);
    await rename(tempPath, path);

    this.openFiles.set(path, content);
  }

  async streamLargeFile(path, processor) {
    const stream = createReadStream(path, {
      highWaterMark: 16 * 1024,
      encoding: 'utf8',
    });

    for await (const chunk of stream) {
      await processor(chunk);
      // Yield to event loop
      await new Promise((resolve) => setImmediate(resolve));
    }
  }
}
```

### 7. Terminal Rendering (`lib/terminal.js`)

```javascript
export class TerminalRenderer {
  constructor() {
    this.buffer = [];
    this.frameTime = 16; // 60 FPS
    this.lastFrame = 0;
    this.colors = {
      reset: '\x1b[0m',
      red: '\x1b[31m',
      green: '\x1b[32m',
      yellow: '\x1b[33m',
      blue: '\x1b[34m',
      gray: '\x1b[90m',
    };
  }

  write(text, color = null) {
    const colored = color ? `${this.colors[color]}${text}${this.colors.reset}` : text;
    this.buffer.push(colored);
    this.scheduleRender();
  }

  scheduleRender() {
    const now = Date.now();
    if (now - this.lastFrame < this.frameTime) {
      setImmediate(() => this.render());
    } else {
      this.render();
    }
  }

  render() {
    if (this.buffer.length === 0) return;

    const output = this.buffer.join('');
    process.stdout.write(output);

    this.buffer = [];
    this.lastFrame = Date.now();
  }

  progress(text) {
    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let current = 0;

    const interval = setInterval(() => {
      process.stdout.write(`\r${frames[current]} ${text}`);
      current = (current + 1) % frames.length;
    }, 80);

    return () => {
      clearInterval(interval);
      process.stdout.write('\r\x1b[K');
    };
  }
}
```

### 8. Undo/Redo System (`lib/undo.js`)

```javascript
export class UndoManager {
  constructor(maxHistory = 100) {
    this.history = [];
    this.pointer = -1;
    this.maxHistory = maxHistory;
  }

  push(operation) {
    // Remove any redo history
    this.history = this.history.slice(0, this.pointer + 1);

    // Add new operation
    this.history.push(operation);
    this.pointer++;

    // Limit history size
    if (this.history.length > this.maxHistory) {
      this.history.shift();
      this.pointer--;
    }
  }

  async undo() {
    if (this.pointer < 0) {
      throw new Error('Nothing to undo');
    }

    const operation = this.history[this.pointer];
    await this.revert(operation);
    this.pointer--;
  }

  async redo() {
    if (this.pointer >= this.history.length - 1) {
      throw new Error('Nothing to redo');
    }

    this.pointer++;
    const operation = this.history[this.pointer];
    await this.apply(operation);
  }

  async revert(operation) {
    switch (operation.type) {
      case 'file:write':
        await writeFile(operation.path, operation.oldContent);
        break;
      case 'file:create':
        await unlink(operation.path);
        break;
      case 'file:delete':
        await writeFile(operation.path, operation.content);
        break;
    }
  }
}
```

## Package Configuration

### package.json

```json
{
  "name": "fffloyd",
  "version": "1.0.0",
  "description": "AI-powered coding assistant CLI",
  "type": "module",
  "bin": {
    "fffloyd": "./bin/fffloyd"
  },
  "engines": {
    "node": ">=24.0.0",
    "npm": ">=10.0.0"
  },
  "scripts": {
    "start": "node index.js",
    "dev": "node --watch index.js",
    "test": "node --test",
    "test:watch": "node --test --watch",
    "test:coverage": "node --test --experimental-test-coverage",
    "lint": "eslint .",
    "format": "prettier --write ."
  },
  "dependencies": {
    // No external dependencies needed - using native fetch for OpenRouter
  },
  "devDependencies": {
    "eslint": "^8.57.0",
    "prettier": "^3.2.5"
  },
  "keywords": ["cli", "ai", "coding", "assistant"],
  "author": "Floyd Noel",
  "license": "MIT"
}
```

## Performance Optimizations

### Memory Management

```javascript
// Object pooling for frequently created objects
class ObjectPool {
  constructor(factory, reset, maxSize = 100) {
    this.factory = factory;
    this.reset = reset;
    this.pool = [];
    this.maxSize = maxSize;
  }

  acquire() {
    return this.pool.pop() || this.factory();
  }

  release(obj) {
    if (this.pool.length < this.maxSize) {
      this.reset(obj);
      this.pool.push(obj);
    }
  }
}
```

### Stream Processing

```javascript
// Process large files efficiently
async function* readLines(path) {
  const stream = createReadStream(path);
  let buffer = '';

  for await (const chunk of stream) {
    buffer += chunk;
    const lines = buffer.split('\n');
    buffer = lines.pop();

    for (const line of lines) {
      yield line;
    }
  }

  if (buffer) yield buffer;
}
```

## Error Handling

### Custom Error Classes

```javascript
export class CLIError extends Error {
  constructor(message, code, recoverable = true) {
    super(message);
    this.name = 'CLIError';
    this.code = code;
    this.recoverable = recoverable;
  }
}

export class FileError extends CLIError {
  constructor(message, path) {
    super(message, 'FILE_ERROR');
    this.path = path;
  }
}

export class AIError extends CLIError {
  constructor(message, status) {
    super(message, 'AI_ERROR');
    this.status = status;
  }
}
```

### 9. Setup Flow (`lib/setup.js`)

```javascript
import { createInterface } from 'readline/promises';
import { Config } from './config.js';

export class Setup {
  constructor() {
    this.rl = createInterface({
      input: process.stdin,
      output: process.stdout,
    });
  }

  async run() {
    console.clear();
    await this.welcome();
    const apiKey = await this.getApiKey();
    const model = await this.selectModel();
    const settings = await this.getSettings();

    // Save configuration
    await Config.save({
      apiKey,
      defaultModel: model,
      ...settings,
      version: '1.0.0',
      createdAt: new Date().toISOString(),
    });

    console.log('\n✓ fffloyd is ready to use!\n');
    console.log('Quick tips:');
    console.log('• Just type naturally: "create a React component"');
    console.log('• Use /help to see available commands');
    console.log('• Use /model to switch between AI models\n');

    this.rl.close();
  }

  async welcome() {
    console.log('Welcome to fffloyd! 🚀');
    console.log('Your AI-powered coding assistant.\n');
    console.log('I notice this is your first time using fffloyd.');
    console.log("Let's get you set up in under a minute.\n");

    await this.rl.question('Press Enter to continue...');
  }

  async getApiKey() {
    console.log('\n' + '═'.repeat(60));
    console.log("\nTo use fffloyd, you'll need an OpenRouter API key.");
    console.log('This gives you access to 100+ AI models.\n');
    console.log('═'.repeat(60) + '\n');

    const hasKey = await this.rl.question('Do you have an OpenRouter API key? (y/n): ');

    if (hasKey.toLowerCase() !== 'y') {
      console.log("\nNo problem! Here's how to get one:\n");
      console.log('1. Open: https://openrouter.ai/keys');
      console.log('2. Sign in with Google, GitHub, or email');
      console.log('3. Create a new API key');
      console.log('4. Copy the key (starts with "sk-or-...")\n');

      await this.rl.question('Press Enter when you have your key...');
    }

    let apiKey;
    while (!apiKey || !apiKey.startsWith('sk-or-')) {
      apiKey = await this.rl.question('\n> Paste your OpenRouter API key: ');

      if (!apiKey.startsWith('sk-or-')) {
        console.log('⚠️  Invalid key format. OpenRouter keys start with "sk-or-"');
      }
    }

    // Validate key with API
    const isValid = await this.validateApiKey(apiKey);
    if (!isValid) {
      console.log('⚠️  Could not validate API key. Please check and try again.');
      process.exit(1);
    }

    console.log('✓ API key validated and saved securely\n');
    return apiKey;
  }

  async validateApiKey(apiKey) {
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: { Authorization: `Bearer ${apiKey}` },
      });
      return response.ok;
    } catch {
      return false;
    }
  }

  async selectModel() {
    console.log("\nLet's choose your default AI model.");
    console.log('You can change this anytime with /model.\n');

    const models = [
      {
        id: 'anthropic/claude-3.5-sonnet',
        name: 'Claude 3.5 Sonnet',
        price: '$3/1M tokens',
        desc: 'Best overall, fast',
      },
      {
        id: 'openai/gpt-4-turbo',
        name: 'GPT-4 Turbo',
        price: '$10/1M tokens',
        desc: 'Powerful, reliable',
      },
      {
        id: 'anthropic/claude-3-opus',
        name: 'Claude 3 Opus',
        price: '$15/1M tokens',
        desc: 'Most capable',
      },
      {
        id: 'meta-llama/llama-3.1-70b',
        name: 'Llama 3.1 70B',
        price: '$0.70/1M tokens',
        desc: 'Open source, good',
      },
      {
        id: 'google/gemini-pro-1.5',
        name: 'Gemini Pro 1.5',
        price: '$3.50/1M tokens',
        desc: 'Long context',
      },
    ];

    console.log('Popular choices:');
    models.forEach((m, i) => {
      console.log(`${i + 1}. ${m.name.padEnd(20)} - ${m.desc} (${m.price})`);
    });

    const choice = (await this.rl.question('\nEnter choice (1-5) [1]: ')) || '1';
    const selected = models[parseInt(choice) - 1] || models[0];

    console.log(`\n✓ Default model set to: ${selected.name}\n`);
    return selected.id;
  }

  async getSettings() {
    console.log('Almost done! Just a few optional settings:\n');

    const costWarning = await this.rl.question(
      'Enable cost warnings? (warns when session exceeds $1) [Y/n]: '
    );
    const showTokens = await this.rl.question('Show token count after each response? [y/N]: ');
    const theme = (await this.rl.question('Theme (dark/light/auto) [auto]: ')) || 'auto';

    console.log('\n✓ Settings saved');

    return {
      settings: {
        costWarnings: costWarning.toLowerCase() !== 'n',
        costWarningThreshold: 1.0,
        showTokenCount: showTokens.toLowerCase() === 'y',
        theme,
      },
    };
  }
}
```

## Security Considerations

### API Key Management

```javascript
import { homedir } from 'os';
import { join } from 'path';

export class SecureConfig {
  static async loadApiKey() {
    const configPath = join(homedir(), '.fffloyd', 'config.json');
    const config = await readFile(configPath, 'utf8');
    const parsed = JSON.parse(config);

    if (!parsed.apiKey) {
      throw new Error('API key not configured. Run: fffloyd --configure');
    }

    return parsed.apiKey;
  }

  static async saveApiKey(apiKey) {
    const configDir = join(homedir(), '.fffloyd');
    await mkdir(configDir, { recursive: true });

    const configPath = join(configDir, 'config.json');
    const config = { apiKey, timestamp: Date.now() };

    await writeFile(configPath, JSON.stringify(config, null, 2));
    await chmod(configPath, 0o600); // Read/write for owner only
  }
}
```

## Development Workflow

### Local Development

```bash
# Start in watch mode
npm run dev

# Run tests in watch mode
npm run test:watch

# Check code coverage
npm run test:coverage

# Lint and format
npm run lint
npm run format
```

### Debugging

```bash
# Debug with Chrome DevTools
node --inspect index.js

# Debug with VS Code
# Use .vscode/launch.json configuration

# Profile performance
node --cpu-prof index.js
node --heap-prof index.js
```

## Deployment

### npm Package Publishing

```bash
# Bump version
npm version patch/minor/major

# Publish to npm
npm publish

# Tag release
git tag v1.0.0
git push --tags
```

### Installation

```bash
# Global installation
npm install -g fffloyd

# Or use npx
npx fffloyd
```
