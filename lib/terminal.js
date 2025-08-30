import { createInterface } from 'readline';
import { stdin, stdout } from 'process';
import { Accessibility } from './accessibility.js';

export class Terminal {
  constructor() {
    this.accessibility = new Accessibility();

    this.rl = createInterface({
      input: stdin,
      output: stdout,
      prompt: '> ',
      terminal: true,
      historySize: 1000,
      completer: this.completer ? this.completer.bind(this) : undefined,
      removeHistoryDuplicates: true,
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
      removeHistoryDuplicates: true,
    });
    this.setupKeybindings();
  }

  setupKeybindings() {
    // Preserve all native readline keybindings
    // Only add our custom handlers without breaking defaults

    // Handle Ctrl+C gracefully
    this.rl.on('SIGINT', () => {
      this.writeLine('\n\nExiting fffloyd... Goodbye! 👋\n');
      process.exit(0);
    });

    // Handle terminal resize
    process.stdout.on('resize', () => {
      this.rl._refreshLine();
    });
  }

  async question(prompt, options = {}) {
    return new Promise((resolve) => {
      if (options.masked) {
        // For masked input, temporarily modify the output
        let input = '';
        const onData = (char) => {
          const str = char.toString();

          // Handle special keys
          if (str === '\r' || str === '\n') {
            stdin.removeListener('data', onData);
            stdin.setRawMode(false);
            stdin.pause();
            this.writeLine(''); // New line after input
            resolve(input);
          } else if (str === '\u0003') {
            // Ctrl+C
            stdin.removeListener('data', onData);
            stdin.setRawMode(false);
            stdin.pause();
            process.exit(0);
          } else if (str === '\u007f' || str === '\b') {
            // Backspace
            if (input.length > 0) {
              input = input.slice(0, -1);
              this.write('\b \b'); // Move back, write space, move back again
            }
          } else if (str.charCodeAt(0) >= 32) {
            // Regular character
            input += str;
            this.write('•'); // Show bullet instead of actual character
          }
        };

        this.write(prompt);
        stdin.setRawMode(true);
        stdin.resume();
        stdin.on('data', onData);
      } else {
        this.rl.question(prompt, resolve);
      }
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
    return this.accessibility.format(message, 'error');
  }

  formatSuccess(message) {
    return this.accessibility.format(message, 'success');
  }

  formatWarning(message) {
    return this.accessibility.format(message, 'warning');
  }

  formatInfo(message) {
    return this.accessibility.format(message, 'info');
  }

  formatCode(code) {
    return this.accessibility.format(code, 'code');
  }

  formatBold(text) {
    return this.accessibility.format(text, 'bold');
  }

  formatDim(text) {
    return this.accessibility.format(text, 'dim');
  }

  // Accessibility methods
  setTheme(theme) {
    return this.accessibility.setTheme(theme);
  }

  enableTextOnlyMode() {
    this.accessibility.enableTextOnlyMode();
  }

  disableTextOnlyMode() {
    this.accessibility.disableTextOnlyMode();
  }

  enableScreenReaderMode() {
    this.accessibility.enableScreenReaderMode();
  }

  getAccessibilityStatus() {
    return this.accessibility.getStatus();
  }
}
