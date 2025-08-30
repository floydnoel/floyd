#!/usr/bin/env node

/**
 * fffloyd CLI Demo Script
 *
 * This demonstrates the fffloyd CLI architecture without requiring
 * an actual OpenRouter API key. It showcases the zero-dependency
 * approach and the modular structure.
 */

import { Terminal } from './lib/terminal.js';
import { ContextManager } from './lib/context-manager.js';
// import { FileHandler } from './lib/file-handler.js'; // Not used in demo

console.log('\n🚀 fffloyd CLI Demo\n');
console.log('This is a demonstration of the fffloyd CLI architecture.');
console.log('The actual CLI requires an OpenRouter API key to function.\n');

// Demonstrate Terminal capabilities
const terminal = new Terminal();
console.log(terminal.formatBold('Terminal Features:'));
console.log(terminal.formatSuccess('Success messages'));
console.log(terminal.formatError('Error messages'));
console.log(terminal.formatWarning('Warning messages'));
console.log(terminal.formatInfo('Info messages'));
console.log(terminal.formatDim('Dimmed text for less important info\n'));

// Demonstrate Context Manager
const contextManager = new ContextManager(1000);
console.log(terminal.formatBold('Context Management:'));
contextManager.addMessage('user', 'How do I create a React component?');
contextManager.addMessage('assistant', "Here's how to create a React component...");
const stats = contextManager.getStats();
console.log(`Messages: ${stats.messageCount}`);
console.log(`Tokens: ${stats.currentTokens}/${stats.maxTokens}`);
console.log(`Usage: ${stats.usage}%\n`);

// Demonstrate File Handler
// const fileHandler = new FileHandler(); // Not used in demo
console.log(terminal.formatBold('File Operations:'));
console.log('- Atomic file writes with automatic backups');
console.log('- Undo/redo capability');
console.log('- Path traversal protection');
console.log('- Sensitive file detection\n');

// Show available commands
console.log(terminal.formatBold('Available Commands:'));
const commands = [
  '/help - Show available commands',
  '/model - Switch AI model',
  '/context - Show context usage',
  '/cost - Show session cost',
  '/undo - Undo last file operation',
  '/save - Save conversation',
  '/load - Load conversation',
  '/clear - Clear screen',
  '/exit - Exit fffloyd',
];
commands.forEach((cmd) => console.log(`  ${cmd}`));

console.log(`\n${terminal.formatBold('Key Features:')}`);
console.log('✅ Zero runtime dependencies');
console.log('✅ Node.js 24+ with native features');
console.log('✅ 100+ AI models via OpenRouter');
console.log('✅ Smart context compression');
console.log('✅ Secure API key storage');
console.log('✅ Atomic file operations');
console.log('✅ Cost tracking');
console.log('✅ 60+ FPS terminal rendering\n');

console.log(terminal.formatInfo('To use fffloyd, install it globally:'));
console.log(terminal.formatCode('npm install -g fffloyd\n'));

console.log(terminal.formatInfo('Then run:'));
console.log(terminal.formatCode('f\n'));

console.log('For more information, see the documentation in the project repository.');
console.log('https://github.com/floydnoel/floyd\n');

// Clean up
terminal.close();
process.exit(0);
