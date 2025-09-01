/**
 * Progress indicators for long-running operations
 * Zero-dependency implementation using ANSI escape codes
 */

export class ProgressIndicator {
  constructor(terminal) {
    this.terminal = terminal;
    this.spinner = null;
    this.progressBar = null;
  }

  /**
   * Start a spinner with optional message
   */
  startSpinner(message = 'Processing...') {
    if (this.spinner) this.stopSpinner();

    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let frameIndex = 0;

    this.spinner = {
      message,
      interval: setInterval(() => {
        const frame = frames[frameIndex];
        const text = `${this.terminal.formatDim(frame)} ${message}`;

        this.terminal.clearLine();
        this.terminal.write(text);

        frameIndex = (frameIndex + 1) % frames.length;
      }, 80),
    };
  }

  /**
   * Stop the current spinner
   */
  stopSpinner(finalMessage = null) {
    if (!this.spinner) return;

    clearInterval(this.spinner.interval);
    this.terminal.clearLine();

    if (finalMessage) {
      this.terminal.writeLine(finalMessage);
    }

    this.spinner = null;
  }

  /**
   * Show a progress bar
   */
  showProgressBar(current, total, label = '') {
    const width = Math.min(30, process.stdout.columns - 20);
    const percentage = Math.min(100, Math.round((current / total) * 100));
    const filled = Math.round((width * current) / total);
    const empty = width - filled;

    const bar =
      this.terminal.formatInfo('█'.repeat(filled)) + this.terminal.formatDim('░'.repeat(empty));

    const text = `${label} [${bar}] ${percentage}%`;

    this.terminal.clearLine();
    this.terminal.write(text);

    if (current >= total) {
      this.terminal.writeLine('');
    }
  }

  /**
   * Show a simple loading animation with dots
   */
  startDots(message = 'Loading') {
    if (this.dots) this.stopDots();

    let dotCount = 0;

    this.dots = {
      message,
      interval: setInterval(() => {
        const dots = '.'.repeat(dotCount);
        const spaces = ' '.repeat(3 - dotCount);
        const text = `${message}${dots}${spaces}`;

        this.terminal.clearLine();
        this.terminal.write(this.terminal.formatDim(text));

        dotCount = (dotCount + 1) % 4;
      }, 500),
    };
  }

  /**
   * Stop dots animation
   */
  stopDots(finalMessage = null) {
    if (!this.dots) return;

    clearInterval(this.dots.interval);
    this.terminal.clearLine();

    if (finalMessage) {
      this.terminal.writeLine(finalMessage);
    }

    this.dots = null;
  }

  /**
   * Show a countdown timer
   */
  async countdown(seconds, message = 'Waiting') {
    for (let i = seconds; i > 0; i--) {
      this.terminal.clearLine();
      this.terminal.write(`${message}: ${i}s`);
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }
    this.terminal.clearLine();
  }

  /**
   * Clean up any active indicators
   */
  cleanup() {
    if (this.spinner) this.stopSpinner();
    if (this.dots) this.stopDots();
  }
}
