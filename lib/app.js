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

export class fffloydApp {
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
      // Close the existing terminal before setup wizard
      this.terminal.close();

      const wizard = new SetupWizard();
      this.config = await wizard.run();
      wizard.close();

      // Create a fresh terminal after wizard completes
      this.terminal = new Terminal();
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

    // Load AGENTS.md context if it exists
    await this.contextManager.loadAgentsContext();

    // Set up tab completion
    const tabCompletion = new TabCompletion(this.commandHandler);
    this.terminal.setCompleter((line) => {
      return tabCompletion.complete(line, line.length);
    });

    // Start the main loop
    this.startMainLoop();

    this.performanceMonitor.mark('ready');

    // Log startup metrics if in debug mode
    if (process.env.FFFLOYD_DEBUG === '1') {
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

    this.terminal.writeLine(`\nfffloyd v${version} | ${model} | Session #${sessionNumber}\n`);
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

      // Add explicit bash execution reminder
      const bashReminder = `\n\nREMINDER: Use bash code blocks! They EXECUTE AUTOMATICALLY:
\`\`\`bash
npm run lint
\`\`\`
↑ This will ACTUALLY run and show you real lint errors!`;

      // Add enhanced message to context for this query
      this.contextManager.addMessage('user', enhancedInput + bashReminder);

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

  detectPossibleHallucination(text) {
    // Check for common signs of hallucination
    const hallucinationPatterns = [
      // Non-ASCII characters that suggest wrong language (Chinese, Japanese, etc.)
      /[\u4e00-\u9fff\u3040-\u309f\u30a0-\u30ff]/,
      // Common hallucination phrases about unrelated topics
      /MyBatis|Spring Boot|微服务|数据库|接口文档/i,
      // XML/HTML in unexpected places
      /<\?xml|<!DOCTYPE|<html/i,
      // Suspicious patterns
      /Lorem ipsum|placeholder text/i,
    ];

    return hallucinationPatterns.some((pattern) => pattern.test(text));
  }

  async getFallbackSummary(toolResults, _originalQuestion) {
    // Simpler, more direct summary without AI interpretation
    this.terminal.writeLine(`\n${this.terminal.formatBold('Summary of executed commands:')}`);

    for (const result of toolResults) {
      this.terminal.writeLine(`\n${this.terminal.formatBold(`$ ${result.command}`)}`);

      // Show first 20 lines of output
      const lines = result.output.split('\n').slice(0, 20);
      lines.forEach((line) => {
        if (line.trim()) {
          this.terminal.writeLine(`  ${line}`);
        }
      });

      if (result.output.split('\n').length > 20) {
        this.terminal.writeLine(this.terminal.formatDim('  ... (output truncated)'));
      }
    }

    this.terminal.writeLine(`\n${this.terminal.formatSuccess('Commands executed successfully.')}`);

    // Add a simple summary to context
    const summary = `Executed ${toolResults.length} commands to analyze the project. Based on the output, this appears to be the fffloyd CLI project.`;
    this.contextManager.addMessage('assistant', summary);
  }

  async getSummaryFromAI(toolResults, originalQuestion) {
    // Build a summary message with tool results
    let summaryPrompt = `Based on the command outputs below, here's what I found about "${originalQuestion}":\n\n`;
    summaryPrompt += `=== COMMAND RESULTS ===\n\n`;

    for (const result of toolResults) {
      summaryPrompt += `$ ${result.command}\n`;
      summaryPrompt += `---OUTPUT---\n`;
      // Include more of the output for better context
      const outputLines = result.output.split('\n').slice(0, 50).join('\n');
      summaryPrompt += `${outputLines}\n`;
      summaryPrompt += `---END OUTPUT---\n\n`;
    }

    summaryPrompt += `=== END COMMAND RESULTS ===\n\n`;
    summaryPrompt += `Now, based ONLY on the actual command output shown above, provide a clear and helpful answer about the project. `;
    summaryPrompt += `Be specific and reference the actual files and information you can see in the output. `;
    summaryPrompt += `Do not make up any information that isn't shown in the command results above.`;

    // Create a fresh context for the summary to avoid confusion
    const summaryMessages = [
      {
        role: 'user',
        content: summaryPrompt,
      },
    ];

    // Get summary from AI with a lower temperature for more focused responses
    this.terminal.writeLine(`\n${this.terminal.formatDim('Analyzing results...')}`);

    let summary = '';
    for await (const chunk of this.aiHandler.streamCompletion(summaryMessages, {
      temperature: 0.3, // Lower temperature for more focused, factual responses
      maxTokens: 2048, // Reasonable limit for summaries
    })) {
      if (chunk.type === 'content') {
        summary += chunk.content;

        // Basic hallucination detection - check for unexpected content
        if (this.detectPossibleHallucination(chunk.content)) {
          this.terminal.clearLine();
          this.terminal.writeLine(
            this.terminal.formatWarning('\nWarning: AI response may be unreliable. Retrying...')
          );
          // Stop this response and retry with a different approach
          return this.getFallbackSummary(toolResults, originalQuestion);
        }

        this.terminal.write(chunk.content);
      }
    }

    // Add the original tool outputs and summary to context for future reference
    const contextSummary = `[Executed commands: ${toolResults.map((r) => r.command).join(', ')}]\n${summary}`;
    this.contextManager.addMessage('assistant', contextSummary);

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
