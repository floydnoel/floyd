/**
 * Accessibility features for fffloyd CLI
 * Provides text-only mode, screen reader support, and configurable themes
 */

export class Accessibility {
  constructor() {
    this.textOnlyMode = false;
    this.screenReaderMode = false;
    this.currentTheme = 'default';

    // Color themes
    this.themes = {
      default: {
        bold: '\x1b[1m',
        dim: '\x1b[2m',
        success: '\x1b[32m',
        error: '\x1b[31m',
        warning: '\x1b[33m',
        info: '\x1b[36m',
        code: '\x1b[90m',
        reset: '\x1b[0m',
      },

      // High contrast theme for better visibility
      highContrast: {
        bold: '\x1b[1;97m', // Bright white
        dim: '\x1b[90m', // Bright black (gray)
        success: '\x1b[1;92m', // Bright green
        error: '\x1b[1;91m', // Bright red
        warning: '\x1b[1;93m', // Bright yellow
        info: '\x1b[1;96m', // Bright cyan
        code: '\x1b[1;95m', // Bright magenta
        reset: '\x1b[0m',
      },

      // Monochrome theme (no colors)
      monochrome: {
        bold: '\x1b[1m',
        dim: '',
        success: '',
        error: '\x1b[1m',
        warning: '\x1b[1m',
        info: '',
        code: '',
        reset: '\x1b[0m',
      },

      // Dark theme optimized for dark terminals
      dark: {
        bold: '\x1b[1;37m',
        dim: '\x1b[90m',
        success: '\x1b[32m',
        error: '\x1b[91m',
        warning: '\x1b[93m',
        info: '\x1b[94m',
        code: '\x1b[35m',
        reset: '\x1b[0m',
      },

      // Light theme optimized for light terminals
      light: {
        bold: '\x1b[1;30m',
        dim: '\x1b[37m',
        success: '\x1b[32m',
        error: '\x1b[31m',
        warning: '\x1b[33m',
        info: '\x1b[34m',
        code: '\x1b[35m',
        reset: '\x1b[0m',
      },
    };

    // Check environment for accessibility preferences
    this.detectEnvironment();
  }

  /**
   * Detect environment accessibility settings
   */
  detectEnvironment() {
    // Check for screen reader
    if (process.env.SCREEN_READER || process.env.NVDA || process.env.JAWS) {
      this.screenReaderMode = true;
      this.textOnlyMode = true;
    }

    // Check for no-color preference
    if (process.env.NO_COLOR || process.env.FFFLOYD_NO_COLOR) {
      this.currentTheme = 'monochrome';
    }

    // Check for text-only mode
    if (process.env.FFFLOYD_TEXT_ONLY) {
      this.textOnlyMode = true;
    }

    // Check for theme preference
    if (process.env.FFFLOYD_THEME) {
      const theme = process.env.FFFLOYD_THEME.toLowerCase();
      if (this.themes[theme]) {
        this.currentTheme = theme;
      }
    }

    // Check terminal capabilities
    if (!process.stdout.isTTY) {
      // Not a TTY, use text-only mode
      this.textOnlyMode = true;
      this.currentTheme = 'monochrome';
    }
  }

  /**
   * Enable text-only mode
   */
  enableTextOnlyMode() {
    this.textOnlyMode = true;
    this.currentTheme = 'monochrome';
  }

  /**
   * Disable text-only mode
   */
  disableTextOnlyMode() {
    this.textOnlyMode = false;
    this.currentTheme = 'default';
  }

  /**
   * Enable screen reader mode
   */
  enableScreenReaderMode() {
    this.screenReaderMode = true;
    this.textOnlyMode = true;
    this.currentTheme = 'monochrome';
  }

  /**
   * Set color theme
   */
  setTheme(themeName) {
    if (this.themes[themeName]) {
      this.currentTheme = themeName;
      return true;
    }
    return false;
  }

  /**
   * Get current theme
   */
  getTheme() {
    return this.textOnlyMode ? this.themes.monochrome : this.themes[this.currentTheme];
  }

  /**
   * Format text with appropriate styling
   */
  format(text, style) {
    if (this.textOnlyMode) {
      // In text-only mode, use text indicators instead of colors
      switch (style) {
        case 'success':
          return `[SUCCESS] ${text}`;
        case 'error':
          return `[ERROR] ${text}`;
        case 'warning':
          return `[WARNING] ${text}`;
        case 'info':
          return `[INFO] ${text}`;
        case 'bold':
          return `**${text}**`;
        case 'dim':
          return `(${text})`;
        case 'code':
          return `\`${text}\``;
        default:
          return text;
      }
    }

    const theme = this.getTheme();
    const colorCode = theme[style] || '';
    const reset = theme.reset || '';

    return colorCode ? `${colorCode}${text}${reset}` : text;
  }

  /**
   * Strip ANSI codes from text
   */
  stripAnsi(text) {
    // eslint-disable-next-line no-control-regex
    return text.replace(/\x1b\[[0-9;]*m/g, '');
  }

  /**
   * Format output for screen readers
   */
  formatForScreenReader(text) {
    if (!this.screenReaderMode) {
      return text;
    }

    // Add pauses and emphasis for screen readers
    text = text.replace(/\n\n+/g, '\n[pause]\n');
    text = text.replace(/^#+\s+(.+)$/gm, '[heading] $1 [end heading]');
    text = text.replace(/^\* /gm, '[bullet] ');
    text = text.replace(/^\d+\. /gm, '[number] ');
    text = text.replace(/`([^`]+)`/g, '[code] $1 [end code]');

    return text;
  }

  /**
   * Create accessible progress indicator
   */
  createProgressIndicator(label = 'Processing') {
    if (this.textOnlyMode) {
      return {
        start: () => `[${label} started]`,
        update: (percent) => `[${label}: ${percent}% complete]`,
        end: () => `[${label} completed]`,
      };
    }

    const frames = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    let frameIndex = 0;

    return {
      start: () => {
        const frame = frames[frameIndex];
        frameIndex = (frameIndex + 1) % frames.length;
        return `${frame} ${label}`;
      },
      update: (percent) => `${label}: ${percent}%`,
      end: () => `✓ ${label}`,
    };
  }

  /**
   * Create accessible table
   */
  formatTable(headers, rows) {
    if (this.textOnlyMode || this.screenReaderMode) {
      // Format as list for screen readers
      const lines = [];

      rows.forEach((row, index) => {
        lines.push(`[Item ${index + 1}]`);
        headers.forEach((header, i) => {
          lines.push(`  ${header}: ${row[i]}`);
        });
      });

      return lines.join('\n');
    }

    // Calculate column widths
    const widths = headers.map((h, i) => {
      const maxDataWidth = Math.max(...rows.map((r) => String(r[i]).length));
      return Math.max(h.length, maxDataWidth);
    });

    // Create separator
    const separator = widths.map((w) => '-'.repeat(w + 2)).join('+');

    // Format header
    const headerRow = headers.map((h, i) => ` ${h.padEnd(widths[i])} `).join('|');

    // Format data rows
    const dataRows = rows.map((row) => {
      return row.map((cell, i) => ` ${String(cell).padEnd(widths[i])} `).join('|');
    });

    return [separator, headerRow, separator, ...dataRows, separator].join('\n');
  }

  /**
   * Create accessible menu
   */
  formatMenu(title, options) {
    if (this.screenReaderMode) {
      const lines = [`[Menu: ${title}]`];
      options.forEach((option, index) => {
        lines.push(`${index + 1}. ${option.label}${option.disabled ? ' (disabled)' : ''}`);
      });
      lines.push('[End menu]');
      return lines.join('\n');
    }

    if (this.textOnlyMode) {
      const lines = [`--- ${title} ---`];
      options.forEach((option, index) => {
        const prefix = option.disabled ? '  ' : `${index + 1}.`;
        lines.push(`${prefix} ${option.label}`);
      });
      return lines.join('\n');
    }

    const theme = this.getTheme();
    const lines = [`${theme.bold}${title}${theme.reset}`];

    options.forEach((option, index) => {
      if (option.disabled) {
        lines.push(`${theme.dim}   ${option.label}${theme.reset}`);
      } else {
        lines.push(`${theme.info}${index + 1}.${theme.reset} ${option.label}`);
      }
    });

    return lines.join('\n');
  }

  /**
   * Format code block accessibly
   */
  formatCodeBlock(code, language = '') {
    if (this.screenReaderMode) {
      return [
        `[Start code block${language ? ` in ${language}` : ''}]`,
        code,
        '[End code block]',
      ].join('\n');
    }

    if (this.textOnlyMode) {
      const border = '-'.repeat(40);
      return [border, language ? `Language: ${language}` : '', border, code, border]
        .filter(Boolean)
        .join('\n');
    }

    const theme = this.getTheme();
    return `${theme.code}${code}${theme.reset}`;
  }

  /**
   * Get accessibility status
   */
  getStatus() {
    return {
      textOnlyMode: this.textOnlyMode,
      screenReaderMode: this.screenReaderMode,
      currentTheme: this.currentTheme,
      availableThemes: Object.keys(this.themes),
    };
  }

  /**
   * Format keyboard shortcut
   */
  formatShortcut(key, description) {
    if (this.screenReaderMode) {
      return `Keyboard shortcut: ${key} - ${description}`;
    }

    if (this.textOnlyMode) {
      return `[${key}] ${description}`;
    }

    const theme = this.getTheme();
    return `${theme.bold}${key}${theme.reset} ${description}`;
  }

  /**
   * Announce message for screen readers
   */
  announce(message, priority = 'polite') {
    if (!this.screenReaderMode) {
      return message;
    }

    // Add ARIA-like priority markers
    const prefix = priority === 'assertive' ? '[IMPORTANT] ' : '';
    return `${prefix}${message}`;
  }
}
