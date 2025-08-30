import { Terminal } from './terminal.js';
import { Config } from './config.js';
import { AIHandler } from './ai-handler.js';
import { ContextManager } from './context-manager.js';
import { FileHandler } from './file-handler.js';
import { CommandHandler } from './command-handler.js';
import { SetupWizard } from './setup-wizard.js';
import { TabCompletion } from './tab-completion.js';
import { ProgressiveRenderer } from './progressive-renderer.js';
import { ErrorRecovery } from './error-recovery.js';
import { PerformanceMonitor } from './performance-monitor.js';
import { CodeParser } from './code-parser.js';
import { FileRelationships } from './file-relationships.js';
import { ToolExecutor } from './tool-executor.js';
import { enhanceUserPrompt } from './tool-aware-prompt.js';
import { HistoryManager } from './history-manager.js';

export class FloydApp {
  constructor() {
    this.performanceMonitor = new PerformanceMonitor();
    this.performanceMonitor.mark('constructor-start');

    this.terminal = new Terminal();
    this.contextManager = new ContextManager();
    this.fileHandler = new FileHandler();
    this.commandHandler = new CommandHandler(this);
    this.progressiveRenderer = new ProgressiveRenderer(this.terminal);
    this.errorRecovery = new ErrorRecovery();
    this.codeParser = new CodeParser();
    this.fileRelationships = new FileRelationships();
    this.toolExecutor = new ToolExecutor(this);
    this.historyManager = new HistoryManager();
    this.sessionCost = 0;
    this.sessionTokens = 0;

    this.performanceMonitor.mark('constructor-end');
  }

  async initialize() {
    this.performanceMonitor.mark('init');

    // Check for existing config
    if (!(await Config.exists())) {
      const wizard = new SetupWizard();
      this.config = await wizard.run();
      wizard.close();
      this.terminal = new Terminal(); // Reinitialize terminal
    } else {
      this.config = await Config.load();
      this.showWelcome();
    }

    this.performanceMonitor.mark('config-loaded');

    // Load command history
    await this.historyManager.load();
    const history = this.historyManager.getHistory();

    // Apply history to terminal
    if (history.length > 0) {
      history.forEach((cmd) => this.terminal.rl.history.push(cmd));
    }

    // Initialize AI handler
    this.aiHandler = new AIHandler(this.config);

    // Update command handler reference
    this.commandHandler = new CommandHandler(this);

    // Set up tab completion
    const tabCompletion = new TabCompletion(this.commandHandler);
    this.terminal.setCompleter((line) => {
      return tabCompletion.complete(line, line.length);
    });

    // Start the main loop
    this.startMainLoop();

    this.performanceMonitor.mark('ready');

    // Log startup metrics if in debug mode
    if (process.env.FLOYD_DEBUG === '1') {
      const startupTime = global.__STARTUP_TIME
        ? Number(process.hrtime.bigint() - global.__STARTUP_TIME) / 1_000_000
        : 0;
      console.error(`[DEBUG] Total startup time: ${startupTime.toFixed(2)}ms`);
      console.error(`[DEBUG] ${this.performanceMonitor.formatMetrics()}`);
    }
  }

  showWelcome() {
    const version = this.config.version || '1.0.0';
    const model = this.config.defaultModel.split('/').pop();
    const sessionNumber = (this.config.stats.sessionsCount || 0) + 1;

    this.terminal.writeLine(`\nFloyd v${version} | ${model} | Session #${sessionNumber}\n`);
  }

  startMainLoop() {
    this.terminal.setPrompt('> ');
    this.terminal.prompt();

    let multilineBuffer = '';
    let multilineMode = false;

    this.terminal.rl.on('line', async (input) => {
      // Check for multi-line mode toggle (triple backticks)
      if (input === '```') {
        if (!multilineMode) {
          multilineMode = true;
          multilineBuffer = '';
          this.terminal.setPrompt('... ');
          this.terminal.prompt();
          return;
        } else {
          multilineMode = false;
          input = multilineBuffer.trim();
          multilineBuffer = '';
          this.terminal.setPrompt('> ');
          // Process the complete multi-line input
        }
      }

      // If in multi-line mode, accumulate input
      if (multilineMode) {
        multilineBuffer += `${input}\n`;
        this.terminal.prompt();
        return;
      }

      input = input.trim();

      if (!input) {
        this.terminal.prompt();
        return;
      }

      // Save to history
      await this.historyManager.add(input);

      // Handle commands
      if (this.commandHandler.isCommand(input)) {
        const result = await this.commandHandler.handle(input);
        if (result.handled) {
          this.terminal.prompt();
          return;
        }
      }

      // Handle natural language input
      await this.processNaturalLanguage(input);
      this.terminal.prompt();
    });
  }

  async processNaturalLanguage(input) {
    try {
      // Enhance the prompt to encourage tool use
      const enhancedInput = enhanceUserPrompt(input);

      // Add enhanced message to context for this query
      this.contextManager.addMessage('user', enhancedInput);

      // Prepare messages for AI
      const messages = this.contextManager.getMessages();

      // Show thinking indicator
      this.terminal.write(this.terminal.formatDim('Thinking...'));

      // Stream response with progressive rendering
      let response = '';
      let firstChunk = true;
      const streamRenderer = this.progressiveRenderer.createStreamRenderer();

      for await (const chunk of this.aiHandler.streamCompletion(messages, {
        onRetry: (attempt, delay) => {
          this.terminal.writeLine(
            this.terminal.formatWarning(`Retrying (attempt ${attempt})... waiting ${delay}ms`)
          );
        },
      })) {
        if (firstChunk) {
          this.terminal.clearLine();
          this.terminal.writeLine(''); // New line for response
          firstChunk = false;
        }

        if (chunk.type === 'content') {
          response += chunk.content;
          streamRenderer.write(chunk.content);

          // Update usage stats
          if (chunk.usage) {
            this.sessionTokens += chunk.usage.total_tokens || 0;
            const cost = this.aiHandler.calculateCost(chunk.usage, this.aiHandler.model);
            this.sessionCost += cost;

            // Check cost warning
            if (
              this.config.settings.costWarnings &&
              this.sessionCost > this.config.settings.costWarningThreshold
            ) {
              this.terminal.writeLine(
                `\n${this.terminal.formatWarning(`Session cost: $${this.sessionCost.toFixed(4)}`)}`
              );
            }
          }
        }
      }

      // End stream rendering
      streamRenderer.end();

      // Add assistant response to context
      this.contextManager.addMessage('assistant', response);

      // Show token count if enabled
      if (this.config.settings.showTokenCount) {
        const stats = this.contextManager.getStats();
        this.terminal.writeLine(`\n${this.terminal.formatDim(`[Tokens: ${stats.currentTokens}]`)}`);
      }

      this.terminal.writeLine(''); // Extra newline for spacing

      // Execute any tool calls in the response
      const toolResults = await this.toolExecutor.parseAndExecute(response);

      // If there were tool calls, ask AI to provide a summary
      if (toolResults && toolResults.length > 0) {
        await this.getSummaryFromAI(toolResults, input);
      }

      // Process any code blocks for file operations
      await this.processCodeBlocks(response);
    } catch (error) {
      this.terminal.writeLine(this.terminal.formatError(`Error: ${error.message}`));

      if (error.message.includes('401') || error.message.includes('Invalid authentication')) {
        this.terminal.writeLine(
          "\nYour API key may be invalid. Run '/config apikey' to update it."
        );
      } else if (error.message.includes('429')) {
        this.terminal.writeLine(
          "\nRate limit reached. Try again in a moment or switch models with '/model'."
        );
      }
    }
  }

  async processCodeBlocks(response) {
    // Extract code blocks that might be file operations
    const codeBlockRegex = /```(?:javascript|js|typescript|ts|python|py|bash|sh)?\n([\s\S]*?)```/g;
    const fileOpRegex = /^\/\/ File: (.+)$|^# File: (.+)$/m;

    let match;
    while ((match = codeBlockRegex.exec(response)) !== null) {
      const code = match[1];
      const fileMatch = fileOpRegex.exec(code);

      if (fileMatch) {
        const filename = fileMatch[1] || fileMatch[2];
        const content = code.replace(fileOpRegex, '').trim();

        // First show preview
        const preview = await this.fileHandler.write(filename, content, { preview: true });
        if (preview.success && preview.preview) {
          this.terminal.writeLine(`\n${this.terminal.formatBold('Preview of changes:')}`);
          this.terminal.writeLine(preview.diff);
          this.terminal.writeLine(`\n${preview.summary}`);
        }

        const confirm = await this.terminal.question(`\nApply changes to ${filename}? (y/N): `);

        if (confirm.toLowerCase() === 'y') {
          const result = await this.fileHandler.write(filename, content);

          if (result.success) {
            this.terminal.writeLine(this.terminal.formatSuccess(`Wrote to ${filename}`));
          } else {
            this.terminal.writeLine(this.terminal.formatError(result.error));
          }
        }
      }
    }
  }

  async getSummaryFromAI(toolResults, originalQuestion) {
    // Build a summary message with tool results
    let summaryPrompt = `I've executed the following commands to gather information about your project:\n\n`;

    for (const result of toolResults) {
      summaryPrompt += `Command: ${result.command}\n`;
      summaryPrompt += `Output:\n${result.output.substring(0, 1000)}\n\n`;
    }

    summaryPrompt += `Based ONLY on this real data from your project, answer: "${originalQuestion}"\n\n`;
    summaryPrompt += `CRITICAL RULES:\n`;
    summaryPrompt += `- Use ONLY information from the command outputs above\n`;
    summaryPrompt += `- Do NOT make up or hallucinate any information\n`;
    summaryPrompt += `- Be specific and reference actual files/data you saw\n`;
    summaryPrompt += `- If you need more information, say so clearly\n`;
    summaryPrompt += `- Focus on practical, actionable insights for the developer`;

    // Add this as a system message to get a summary
    this.contextManager.addMessage('system', summaryPrompt);

    const messages = this.contextManager.getMessages();

    // Get summary from AI
    this.terminal.writeLine(`\n${this.terminal.formatDim('Analyzing results...')}`);

    let summary = '';
    for await (const chunk of this.aiHandler.streamCompletion(messages)) {
      if (chunk.type === 'content') {
        summary += chunk.content;
        this.terminal.write(chunk.content);
      }
    }

    // Add the summary to context
    this.contextManager.addMessage('assistant', summary);

    this.terminal.writeLine(''); // Extra newline
  }

  async shutdown() {
    // Update stats
    this.config.stats.totalTokens += this.sessionTokens;
    this.config.stats.totalCost += this.sessionCost;
    this.config.stats.sessionsCount += 1;
    await Config.save(this.config);

    // Clean up
    this.fileHandler.clearHistory();
    this.terminal.close();
  }
}
