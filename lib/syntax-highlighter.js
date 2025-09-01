/**
 * Syntax highlighter for code blocks
 * Zero-dependency implementation using ANSI colors
 */

const COLORS = {
  reset: '\x1b[0m',
  keyword: '\x1b[38;5;198m', // Purple
  string: '\x1b[38;5;114m', // Green
  number: '\x1b[38;5;209m', // Orange
  comment: '\x1b[38;5;244m', // Gray
  function: '\x1b[38;5;117m', // Light blue
  variable: '\x1b[38;5;215m', // Light orange
  operator: '\x1b[38;5;203m', // Red
  property: '\x1b[38;5;81m', // Cyan
  className: '\x1b[38;5;226m', // Yellow
  punctuation: '\x1b[38;5;250m', // Light gray
};

// Language-specific keywords
const KEYWORDS = {
  javascript: new Set([
    'const',
    'let',
    'var',
    'function',
    'async',
    'await',
    'class',
    'extends',
    'if',
    'else',
    'for',
    'while',
    'do',
    'switch',
    'case',
    'break',
    'continue',
    'return',
    'throw',
    'try',
    'catch',
    'finally',
    'new',
    'this',
    'super',
    'import',
    'export',
    'default',
    'from',
    'as',
    'static',
    'get',
    'set',
    'typeof',
    'instanceof',
    'in',
    'of',
    'void',
    'delete',
    'yield',
  ]),
  python: new Set([
    'def',
    'class',
    'if',
    'elif',
    'else',
    'for',
    'while',
    'break',
    'continue',
    'return',
    'try',
    'except',
    'finally',
    'raise',
    'import',
    'from',
    'as',
    'lambda',
    'with',
    'assert',
    'global',
    'nonlocal',
    'del',
    'pass',
    'yield',
    'async',
    'await',
    'None',
    'True',
    'False',
    'and',
    'or',
    'not',
    'is',
    'in',
  ]),
  bash: new Set([
    'if',
    'then',
    'else',
    'elif',
    'fi',
    'for',
    'while',
    'do',
    'done',
    'case',
    'esac',
    'function',
    'return',
    'export',
    'source',
    'alias',
    'echo',
    'printf',
    'read',
    'cd',
    'pwd',
    'ls',
    'mkdir',
    'rm',
    'cp',
    'mv',
    'cat',
    'grep',
    'sed',
    'awk',
    'find',
    'chmod',
    'chown',
    'curl',
    'wget',
  ]),
};

export class SyntaxHighlighter {
  /**
   * Detect language from code content or file extension
   */
  static detectLanguage(code, hint = '') {
    hint = hint.toLowerCase();

    // Check explicit hints
    if (hint.includes('js') || hint.includes('javascript')) return 'javascript';
    if (hint.includes('ts') || hint.includes('typescript')) return 'javascript';
    if (hint.includes('py') || hint.includes('python')) return 'python';
    if (hint.includes('sh') || hint.includes('bash')) return 'bash';

    // Simple heuristics based on content
    if (code.includes('function') || code.includes('const ') || code.includes('=>')) {
      return 'javascript';
    }
    if (code.includes('def ') || code.includes('import ') || code.includes('print(')) {
      return 'python';
    }
    if (code.includes('#!/bin/bash') || code.includes('echo ') || code.includes('$')) {
      return 'bash';
    }

    return 'text';
  }

  /**
   * Highlight JavaScript/TypeScript code
   */
  static highlightJavaScript(code) {
    let highlighted = code;

    // Highlight strings (both single and double quotes)
    highlighted = highlighted.replace(
      /(["'`])(?:(?=(\\?))\2[\s\S])*?\1/g,
      (match) => COLORS.string + match + COLORS.reset
    );

    // Highlight comments
    highlighted = highlighted.replace(
      /(\/\/.*$|\/\*[\s\S]*?\*\/)/gm,
      (match) => COLORS.comment + match + COLORS.reset
    );

    // Highlight numbers
    highlighted = highlighted.replace(
      /\b(\d+(?:\.\d+)?)\b/g,
      (match) => COLORS.number + match + COLORS.reset
    );

    // Highlight keywords
    KEYWORDS.javascript.forEach((keyword) => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      highlighted = highlighted.replace(regex, (match) => COLORS.keyword + match + COLORS.reset);
    });

    // Highlight function names
    highlighted = highlighted.replace(
      /\b([a-zA-Z_]\w*)\s*(?=\()/g,
      (match, name) => COLORS.function + name + COLORS.reset
    );

    // Highlight class names (PascalCase)
    highlighted = highlighted.replace(
      /\b([A-Z][a-zA-Z0-9_]*)\b/g,
      (match) => COLORS.className + match + COLORS.reset
    );

    // Highlight operators
    highlighted = highlighted.replace(
      /([+\-*/%=<>!&|^~?:])/g,
      (match) => COLORS.operator + match + COLORS.reset
    );

    return highlighted;
  }

  /**
   * Highlight Python code
   */
  static highlightPython(code) {
    let highlighted = code;

    // Highlight strings
    highlighted = highlighted.replace(
      /(["'])((?:\\.|(?!\1).)*?)\1/g,
      (match) => COLORS.string + match + COLORS.reset
    );

    // Highlight comments
    highlighted = highlighted.replace(/(#.*$)/gm, (match) => COLORS.comment + match + COLORS.reset);

    // Highlight numbers
    highlighted = highlighted.replace(
      /\b(\d+(?:\.\d+)?)\b/g,
      (match) => COLORS.number + match + COLORS.reset
    );

    // Highlight keywords
    KEYWORDS.python.forEach((keyword) => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      highlighted = highlighted.replace(regex, (match) => COLORS.keyword + match + COLORS.reset);
    });

    // Highlight function/class definitions
    highlighted = highlighted.replace(
      /\b(def|class)\s+([a-zA-Z_]\w*)/g,
      (match, keyword, name) =>
        `${COLORS.keyword + keyword + COLORS.reset} ${COLORS.function}${name}${COLORS.reset}`
    );

    return highlighted;
  }

  /**
   * Highlight Bash/Shell code
   */
  static highlightBash(code) {
    let highlighted = code;

    // Highlight strings
    highlighted = highlighted.replace(
      /(["'])((?:\\.|(?!\1).)*?)\1/g,
      (match) => COLORS.string + match + COLORS.reset
    );

    // Highlight comments
    highlighted = highlighted.replace(/(#.*$)/gm, (match) => COLORS.comment + match + COLORS.reset);

    // Highlight variables
    highlighted = highlighted.replace(
      /(\$\w+|\$\{[^}]+\})/g,
      (match) => COLORS.variable + match + COLORS.reset
    );

    // Highlight keywords
    KEYWORDS.bash.forEach((keyword) => {
      const regex = new RegExp(`\\b(${keyword})\\b`, 'g');
      highlighted = highlighted.replace(regex, (match) => COLORS.keyword + match + COLORS.reset);
    });

    return highlighted;
  }

  /**
   * Main highlight function
   */
  static highlight(code, language = null) {
    if (!language) {
      language = this.detectLanguage(code);
    }

    switch (language) {
      case 'javascript':
      case 'js':
      case 'typescript':
      case 'ts':
        return this.highlightJavaScript(code);
      case 'python':
      case 'py':
        return this.highlightPython(code);
      case 'bash':
      case 'sh':
      case 'shell':
        return this.highlightBash(code);
      default:
        return code; // No highlighting for unknown languages
    }
  }

  /**
   * Format a code block with line numbers
   */
  static formatCodeBlock(code, language = null, showLineNumbers = false) {
    const highlighted = this.highlight(code, language);

    if (!showLineNumbers) {
      return highlighted;
    }

    const lines = highlighted.split('\n');
    const maxLineNum = lines.length;
    const padding = String(maxLineNum).length;

    return lines
      .map((line, i) => {
        const lineNum = String(i + 1).padStart(padding, ' ');
        return `${COLORS.comment}${lineNum}│${COLORS.reset} ${line}`;
      })
      .join('\n');
  }
}
