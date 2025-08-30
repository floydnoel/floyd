import { createInterface } from 'readline';
import { stdin, stdout } from 'process';

export class Terminal {
  constructor() {
    this.rl = createInterface({
      input: stdin,
      output: stdout,
      prompt: '> ',
      terminal: true,
      historySize: 1000,
      completer: this.completer ? this.completer.bind(this) : undefined,
    });

    this.setupKeybindings();
  }

  setCompleter(completer) {
    this.completer = completer;
    // Recreate interface with completer
    const oldPrompt = this.rl._prompt;
    this.rl.close();
    this.rl = createInterface({
      input: stdin,
      output: stdout,
      prompt: oldPrompt || '> ',
      terminal: true,
      historySize: 1000,
      completer: completer,
    });
    this.setupKeybindings();
  }

  setupKeybindings() {
    // Preserve all native readline keybindings
    // Only add our custom handlers without breaking defaults

    // Handle Ctrl+C gracefully
    this.rl.on('SIGINT', () => {
      this.writeLine('\n\nExiting Floyd... Goodbye! 👋\n');
      process.exit(0);
    });

    // Handle terminal resize
    process.stdout.on('resize', () => {
      this.rl._refreshLine();
    });
  }

  async question(prompt) {
    return new Promise((resolve) => {
      this.rl.question(prompt, resolve);
    });
  }

  write(text) {
    process.stdout.write(text);
  }

  writeLine(text = '') {
    console.log(text);
  }

  clearLine() {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
  }

  clear() {
    console.clear();
  }

  setPrompt(prompt) {
    this.rl.setPrompt(prompt);
  }

  prompt() {
    this.rl.prompt();
  }

  close() {
    this.rl.close();
  }

  pause() {
    this.rl.pause();
  }

  resume() {
    this.rl.resume();
  }

  getCursorPosition() {
    return {
      cols: process.stdout.columns,
      rows: process.stdout.rows,
    };
  }

  hideCursor() {
    process.stdout.write('\x1B[?25l');
  }

  showCursor() {
    process.stdout.write('\x1B[?25h');
  }

  savePosition() {
    process.stdout.write('\x1B[s');
  }

  restorePosition() {
    process.stdout.write('\x1B[u');
  }

  moveCursor(x, y) {
    process.stdout.moveCursor(x, y);
  }

  formatError(message) {
    return `\x1b[31m❌ ${message}\x1b[0m`;
  }

  formatSuccess(message) {
    return `\x1b[32m✓ ${message}\x1b[0m`;
  }

  formatWarning(message) {
    return `\x1b[33m⚠️  ${message}\x1b[0m`;
  }

  formatInfo(message) {
    return `\x1b[36mℹ ${message}\x1b[0m`;
  }

  formatCode(code) {
    return `\x1b[90m${code}\x1b[0m`;
  }

  formatBold(text) {
    return `\x1b[1m${text}\x1b[0m`;
  }

  formatDim(text) {
    return `\x1b[2m${text}\x1b[0m`;
  }
}
