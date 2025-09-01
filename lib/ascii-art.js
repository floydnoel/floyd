/**
 * ASCII art and gradient colors for fffloyd
 * Zero-dependency implementation using ANSI escape codes
 */

// ANSI color codes for gradient effect
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',

  // Gradient from dark green to cyan
  gradient: [
    '\x1b[38;5;22m', // Dark green
    '\x1b[38;5;28m', // Forest green
    '\x1b[38;5;34m', // Green
    '\x1b[38;5;40m', // Light green
    '\x1b[38;5;46m', // Bright green
    '\x1b[38;5;48m', // Green-cyan
    '\x1b[38;5;50m', // Cyan-green
    '\x1b[38;5;51m', // Cyan
    '\x1b[38;5;87m', // Light cyan
    '\x1b[38;5;123m', // Bright cyan
  ],

  // Additional colors
  yellow: '\x1b[33m',
  green: '\x1b[32m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
};

const LOGO = [
  '   ███████╗███████╗███████╗██╗      ██████╗ ██╗   ██╗██████╗ ',
  '   ██╔════╝██╔════╝██╔════╝██║     ██╔═══██╗╚██╗ ██╔╝██╔══██╗',
  '   █████╗  █████╗  █████╗  ██║     ██║   ██║ ╚████╔╝ ██║  ██║',
  '   ██╔══╝  ██╔══╝  ██╔══╝  ██║     ██║   ██║  ╚██╔╝  ██║  ██║',
  '   ██║     ██║     ██║     ███████╗╚██████╔╝   ██║   ██████╔╝',
  '   ╚═╝     ╚═╝     ╚═╝     ╚══════╝ ╚═════╝    ╚═╝   ╚═════╝ ',
];

const TAGLINE = 'AI-Powered Coding Assistant';

export class AsciiArt {
  /**
   * Apply gradient color to a line of text
   */
  static applyGradient(text, startIndex = 0) {
    const chars = text.split('');
    const colorCount = colors.gradient.length;

    return (
      chars
        .map((char, i) => {
          if (char === ' ' || char === '\n') return char;
          const colorIndex = (startIndex + i) % colorCount;
          return colors.gradient[colorIndex] + char;
        })
        .join('') + colors.reset
    );
  }

  /**
   * Get the logo with gradient colors
   */
  static getLogo() {
    return LOGO.map((line, lineIndex) => {
      return this.applyGradient(line, lineIndex * 2);
    }).join('\n');
  }

  /**
   * Get centered text for the terminal
   */
  static centerText(text, width = process.stdout.columns || 80) {
    const padding = Math.max(0, Math.floor((width - text.length) / 2));
    return ' '.repeat(padding) + text;
  }

  /**
   * Get the full welcome screen
   */
  static getWelcomeScreen(config = {}) {
    const width = process.stdout.columns || 80;
    const output = [];

    // Add some vertical padding
    output.push('');
    output.push('');

    // Add logo (centered if terminal is wide enough)
    if (width >= 65) {
      LOGO.forEach((line, index) => {
        const centeredLine = this.centerText(line, width);
        const coloredLine = this.applyGradient(centeredLine, index * 2);
        output.push(coloredLine);
      });
    } else {
      // For narrow terminals, just show simplified text
      output.push(this.centerText('FFFLOYD', width));
    }

    output.push('');

    // Add tagline
    const tagline = colors.dim + this.centerText(TAGLINE, width) + colors.reset;
    output.push(tagline);

    output.push('');

    // Add version and model info
    if (config.version || config.model) {
      const info = [];
      if (config.version) info.push(`v${config.version}`);
      if (config.model) info.push(config.model);
      const infoLine = colors.cyan + this.centerText(info.join(' | '), width) + colors.reset;
      output.push(infoLine);
      output.push('');
    }

    // Add tips or status
    if (config.tips) {
      output.push(
        colors.dim + this.centerText('─'.repeat(Math.min(50, width - 10)), width) + colors.reset
      );
      config.tips.forEach((tip) => {
        output.push(colors.yellow + this.centerText(tip, width) + colors.reset);
      });
      output.push(
        colors.dim + this.centerText('─'.repeat(Math.min(50, width - 10)), width) + colors.reset
      );
      output.push('');
    }

    return output.join('\n');
  }

  /**
   * Simple progress spinner frames
   */
  static getSpinnerFrames() {
    return ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
  }

  /**
   * Get a progress bar
   */
  static getProgressBar(current, total, width = 30) {
    const percentage = Math.min(100, Math.round((current / total) * 100));
    const filled = Math.round((width * current) / total);
    const empty = width - filled;

    const bar = colors.cyan + '█'.repeat(filled) + colors.dim + '░'.repeat(empty) + colors.reset;
    return `[${bar}] ${percentage}%`;
  }

  /**
   * Format text with color based on type
   */
  static colorize(text, type = 'normal') {
    const colorMap = {
      success: colors.green,
      error: '\x1b[31m', // red
      warning: colors.yellow,
      info: colors.cyan,
      dim: colors.dim,
      bright: colors.bright,
      normal: colors.reset,
    };

    const color = colorMap[type] || colors.reset;
    return color + text + colors.reset;
  }
}
