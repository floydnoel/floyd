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
import { AsciiArt } from './ascii-art.js';
import { AdaptiveUI } from './adaptive-ui.js';
import { UpdateNotifier } from './update-notifier.js';

export class fffloydApp {
  constructor() {
    this.performanceMonitor = new PerformanceMonitor();
    this.performanceMonitor.mark('constructor-start');

    this.terminal = new Terminal();
    this.adaptiveUI = new AdaptiveUI(this.terminal);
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
    
    // Capture full terminal output
    this.terminalOutput = [];
    this.captureTerminalOutput();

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

    // Initialize update notifier
    this.updateNotifier = new UpdateNotifier(this.config);

    // Check for updates in background
    this.updateNotifier
      .check()
      .then((updateMessage) => {
        if (updateMessage) {
          this.terminal.writeLine(updateMessage);
        }
      })
      .catch(() => {
        // Silently fail - updates are non-critical
      });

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

  captureTerminalOutput() {
    // Override terminal write methods to capture output
    const originalWriteLine = this.terminal.writeLine.bind(this.terminal);
    const originalWrite = this.terminal.write.bind(this.terminal);
    const originalClearLine = this.terminal.clearLine.bind(this.terminal);
    
    this.terminal.writeLine = (text) => {
      this.terminalOutput.push({ type: 'line', text, timestamp: Date.now() });
      return originalWriteLine(text);
    };
    
    this.terminal.write = (text) => {
      this.terminalOutput.push({ type: 'partial', text, timestamp: Date.now() });
      return originalWrite(text);
    };
    
    this.terminal.clearLine = () => {
      this.terminalOutput.push({ type: 'clear', timestamp: Date.now() });
      return originalClearLine();
    };
  }

  getFullTerminalOutput() {
    // Reconstruct the terminal session
    let output = '';
    let currentLine = '';
    
    for (const entry of this.terminalOutput) {
      switch (entry.type) {
        case 'line':
          if (currentLine) {
            output += currentLine + '\n';
            currentLine = '';
          }
          output += (entry.text || '') + '\n';
          break;
        case 'partial':
          currentLine += entry.text || '';
          break;
        case 'clear':
          currentLine = '';
          break;
      }
    }
    
    if (currentLine) {
      output += currentLine;
    }
    
    return output;
  }

  showWelcome() {
    const version = this.config.version || '1.0.0';
    const model = this.config.defaultModel.split('/').pop();
    const sessionNumber = (this.config.stats.sessionsCount || 0) + 1;

    // Get adaptive logo based on terminal size
    const adaptiveLogo = this.adaptiveUI.getAdaptiveLogo();

    if (adaptiveLogo) {
      // Use compact logo for small terminals
      this.terminal.writeLine(adaptiveLogo);
      this.terminal.writeLine(
        this.adaptiveUI.formatText(`v${version} | ${model} | Session #${sessionNumber}`)
      );
    } else {
      // Use full ASCII art for larger terminals
      const welcomeScreen = AsciiArt.getWelcomeScreen({
        version,
        model,
        tips: this.adaptiveUI.classification.isSpacious
          ? [
              'Type /help for commands',
              'Use /model to switch AI models',
              'Press Tab for auto-completion',
            ]
          : ['Type /help for help'], // Shorter tips for smaller screens
      });

      this.terminal.writeLine(welcomeScreen);
      this.terminal.writeLine(AsciiArt.colorize(`Session #${sessionNumber}`, 'dim'));
    }

    this.terminal.writeLine('');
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
        onModelFallback: async (failedModel, nextModel, reason, isDefaultFailed) => {
          this.terminal.writeLine(
            this.terminal.formatWarning(
              `Model ${failedModel} ${reason || 'failed'}. Switching to fallback: ${nextModel}`
            )
          );
          
          // If the default model failed, offer to swap
          if (isDefaultFailed && !this.modelSwapOffered) {
            this.modelSwapOffered = true;
            this.pendingModelSwap = { 
              currentDefault: failedModel, 
              newDefault: nextModel 
            };
          }
        },
        onModelSwitch: (requestedModel, actualModel) => {
          this.terminal.writeLine(
            this.terminal.formatSuccess(`Using fallback model: ${actualModel}`)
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
      
      // Offer to swap models if default failed
      if (this.pendingModelSwap) {
        await this.offerModelSwap();
      }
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

  async offerModelSwap() {
    const { currentDefault, newDefault } = this.pendingModelSwap;
    
    this.terminal.writeLine('');
    this.terminal.writeLine(
      this.terminal.formatWarning(
        `💡 Since ${currentDefault} is having issues, would you like to make ${newDefault} your default model?`
      )
    );
    
    const answer = await this.terminal.question('Swap models? (y/N): ');
    
    if (answer.toLowerCase() === 'y' || answer.toLowerCase() === 'yes') {
      try {
        const config = await Config.load();
        
        // Swap the models
        const oldDefault = config.defaultModel;
        config.defaultModel = newDefault;
        
        // Update fallbacks - put old default as first fallback
        if (!config.modelFallbacks) {
          config.modelFallbacks = [];
        }
        
        // Remove the new default from fallbacks if it's there
        config.modelFallbacks = config.modelFallbacks.filter(m => m !== newDefault);
        
        // Add old default as first fallback
        config.modelFallbacks.unshift(oldDefault);
        
        // Save the config
        await Config.save(config);
        
        // Update the AI handler
        this.aiHandler.model = newDefault;
        this.aiHandler.modelFallbacks = config.modelFallbacks;
        
        this.terminal.writeLine(
          this.terminal.formatSuccess(
            `✓ Swapped models! New default: ${newDefault}, First fallback: ${oldDefault}`
          )
        );
      } catch (error) {
        this.terminal.writeLine(
          this.terminal.formatError(`Failed to update config: ${error.message}`)
        );
      }
    } else {
      this.terminal.writeLine(
        this.terminal.formatDim('Model swap cancelled. Continuing with current settings.')
      );
    }
    
    // Clear the pending swap
    this.pendingModelSwap = null;
    this.modelSwapOffered = false;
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

      // Show the full output (already limited to 64KB by tool executor)
      const lines = result.output.split('\n');
      lines.forEach((line) => {
        if (line.trim()) {
          this.terminal.writeLine(`  ${line}`);
        }
      });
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
      // Include the FULL output (tool executor already limits to 64KB)
      summaryPrompt += `${result.output}\n`;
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
