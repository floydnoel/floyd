import { readdirSync, statSync } from 'fs';
import { join, dirname, basename } from 'path';

export class TabCompletion {
  constructor(commandHandler) {
    this.commandHandler = commandHandler;
    this.commands = Object.keys(commandHandler.commands);
  }

  /**
   * Complete partial input
   * @param {string} line - The current input line
   * @param {number} cursor - Cursor position in the line
   * @returns {[string[], string]} - Array of completions and the partial word
   */
  complete(line, cursor) {
    const beforeCursor = line.substring(0, cursor);
    const words = beforeCursor.split(' ');
    const currentWord = words[words.length - 1] || '';
    
    // If line starts with /, complete commands
    if (beforeCursor.startsWith('/')) {
      return this.completeCommand(currentWord);
    }
    
    // Otherwise, complete file paths
    return this.completeFilePath(currentWord);
  }

  /**
   * Complete slash commands
   */
  completeCommand(partial) {
    const matches = this.commands
      .filter(cmd => cmd.startsWith(partial))
      .sort();
    
    return [matches, partial];
  }

  /**
   * Complete file paths
   */
  completeFilePath(partial) {
    try {
      let dir = '.';
      let prefix = '';
      
      if (partial.includes('/')) {
        dir = dirname(partial) || '.';
        prefix = partial.substring(0, partial.lastIndexOf('/') + 1);
        partial = basename(partial);
      }
      
      const files = readdirSync(dir);
      const matches = files
        .filter(file => file.startsWith(partial))
        .map(file => {
          const fullPath = join(dir, file);
          try {
            const stats = statSync(fullPath);
            return prefix + file + (stats.isDirectory() ? '/' : '');
          } catch {
            return prefix + file;
          }
        })
        .sort();
      
      return [matches, prefix + partial];
    } catch {
      return [[], partial];
    }
  }

  /**
   * Get common prefix of an array of strings
   */
  getCommonPrefix(strings) {
    if (strings.length === 0) return '';
    if (strings.length === 1) return strings[0];
    
    let prefix = '';
    const firstString = strings[0];
    
    for (let i = 0; i < firstString.length; i++) {
      const char = firstString[i];
      if (strings.every(str => str[i] === char)) {
        prefix += char;
      } else {
        break;
      }
    }
    
    return prefix;
  }
}