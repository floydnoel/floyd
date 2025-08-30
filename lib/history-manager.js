/**
 * Manage persistent command history
 */

import { mkdir, readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';
import { existsSync } from 'fs';

export class HistoryManager {
  constructor() {
    this.historyDir = join(homedir(), '.fffloyd');
    this.historyFile = join(this.historyDir, 'history.json');
    this.maxHistorySize = 1000;
    this.history = [];
    this.loaded = false;
  }

  /**
   * Load history from disk
   */
  async load() {
    try {
      if (existsSync(this.historyFile)) {
        const data = await readFile(this.historyFile, 'utf8');
        const parsed = JSON.parse(data);
        this.history = parsed.history || [];

        // Limit history size
        if (this.history.length > this.maxHistorySize) {
          this.history = this.history.slice(-this.maxHistorySize);
        }

        this.loaded = true;
        return this.history;
      }
    } catch (error) {
      console.error('Failed to load history:', error.message);
    }

    this.history = [];
    this.loaded = true;
    return this.history;
  }

  /**
   * Save history to disk
   */
  async save() {
    try {
      // Ensure directory exists
      await mkdir(this.historyDir, { recursive: true, mode: 0o700 });

      // Save history
      const data = {
        history: this.history.slice(-this.maxHistorySize),
        lastUpdated: new Date().toISOString(),
      };

      await writeFile(this.historyFile, JSON.stringify(data, null, 2), {
        mode: 0o600,
      });

      return true;
    } catch (error) {
      console.error('Failed to save history:', error.message);
      return false;
    }
  }

  /**
   * Add a command to history
   */
  async add(command) {
    // Don't add empty commands or duplicates of the last command
    if (!command || command.trim() === '') return;

    const trimmed = command.trim();

    // Remove duplicate if it exists
    const existingIndex = this.history.lastIndexOf(trimmed);
    if (existingIndex !== -1) {
      this.history.splice(existingIndex, 1);
    }

    // Add to end of history
    this.history.push(trimmed);

    // Limit size
    if (this.history.length > this.maxHistorySize) {
      this.history = this.history.slice(-this.maxHistorySize);
    }

    // Save asynchronously
    await this.save();
  }

  /**
   * Get history for readline interface
   */
  getHistory() {
    return [...this.history].reverse(); // Readline expects newest first
  }

  /**
   * Clear history
   */
  async clear() {
    this.history = [];
    await this.save();
  }

  /**
   * Search history
   */
  search(query) {
    if (!query) return [];

    const lowerQuery = query.toLowerCase();
    return this.history.filter((cmd) => cmd.toLowerCase().includes(lowerQuery)).slice(-10); // Return last 10 matches
  }

  /**
   * Get statistics
   */
  getStats() {
    const commands = {};
    const commandTypes = {
      questions: 0,
      commands: 0,
      code: 0,
    };

    this.history.forEach((cmd) => {
      // Count command frequency
      const firstWord = cmd.split(' ')[0];
      commands[firstWord] = (commands[firstWord] || 0) + 1;

      // Categorize
      if (cmd.startsWith('/')) {
        commandTypes.commands++;
      } else if (
        cmd.includes('?') ||
        cmd.toLowerCase().includes('how') ||
        cmd.toLowerCase().includes('what') ||
        cmd.toLowerCase().includes('why')
      ) {
        commandTypes.questions++;
      } else {
        commandTypes.code++;
      }
    });

    // Get most used commands
    const topCommands = Object.entries(commands)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([cmd, count]) => ({ command: cmd, count }));

    return {
      totalCommands: this.history.length,
      commandTypes,
      topCommands,
      oldestEntry: this.history[0],
      newestEntry: this.history[this.history.length - 1],
    };
  }
}
