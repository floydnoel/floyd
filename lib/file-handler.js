import { mkdir, readFile, rename, stat, unlink, writeFile } from 'fs/promises';
import { existsSync } from 'fs';
import { basename, dirname, join, relative, resolve } from 'path';
import { tmpdir } from 'os';
import { randomBytes } from 'crypto';
import { DiffViewer } from './diff-viewer.js';

export class FileHandler {
  constructor() {
    this.history = [];
    this.maxHistorySize = 50;
  }

  async read(filepath) {
    const absolutePath = resolve(filepath);
    this.validatePath(absolutePath);

    try {
      const content = await readFile(absolutePath, 'utf8');
      return { success: true, content, path: absolutePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async write(filepath, content, options = {}) {
    const absolutePath = resolve(filepath);
    this.validatePath(absolutePath);

    try {
      // If preview mode, just return the diff
      if (options.preview) {
        const original = existsSync(absolutePath) 
          ? await readFile(absolutePath, 'utf8')
          : '';
        
        const diff = DiffViewer.generateDiff(original, content, filepath);
        const summary = DiffViewer.generateSummary(original, content);
        
        return {
          success: true,
          preview: true,
          diff,
          summary: DiffViewer.formatSummary(summary),
        };
      }

      // Create backup for undo
      const backup = await this.createBackup(absolutePath);

      // Ensure directory exists
      await mkdir(dirname(absolutePath), { recursive: true });

      // Atomic write: write to temp file, then rename
      const tempPath = join(tmpdir(), `floyd-${randomBytes(8).toString('hex')}.tmp`);
      await writeFile(tempPath, content, 'utf8');
      await rename(tempPath, absolutePath);

      // Add to history
      this.addToHistory({
        action: 'write',
        path: absolutePath,
        backup,
        timestamp: Date.now(),
      });

      return { success: true, path: absolutePath };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  async createBackup(filepath) {
    if (!existsSync(filepath)) return null;

    try {
      const content = await readFile(filepath, 'utf8');
      const backupPath = join(tmpdir(), `floyd-backup-${basename(filepath)}-${Date.now()}`);
      await writeFile(backupPath, content);
      return backupPath;
    } catch {
      return null;
    }
  }

  async undo() {
    if (this.history.length === 0) {
      return { success: false, error: 'No operations to undo' };
    }

    const lastOp = this.history.pop();

    try {
      if (lastOp.backup) {
        const backupContent = await readFile(lastOp.backup, 'utf8');
        await writeFile(lastOp.path, backupContent);
        await unlink(lastOp.backup);
      } else if (lastOp.action === 'write') {
        // File was created, remove it
        await unlink(lastOp.path);
      }

      return { success: true, operation: lastOp };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  addToHistory(operation) {
    this.history.push(operation);

    // Limit history size
    if (this.history.length > this.maxHistorySize) {
      const removed = this.history.shift();
      // Clean up old backup
      if (removed.backup && existsSync(removed.backup)) {
        unlink(removed.backup).catch(() => {});
      }
    }
  }

  validatePath(filepath) {
    // Prevent path traversal attacks
    const normalizedPath = resolve(filepath);
    const cwd = process.cwd();
    const relativePath = relative(cwd, normalizedPath);

    if (relativePath.startsWith('..')) {
      throw new Error('Access denied: Path outside working directory');
    }

    // Check for sensitive files
    const sensitivePatterns = [/\.ssh\//, /\.aws\//, /\.env$/, /\.git\/config$/];

    if (sensitivePatterns.some((pattern) => pattern.test(normalizedPath))) {
      throw new Error('Access denied: Sensitive file');
    }
  }

  async getFileInfo(filepath) {
    try {
      const absolutePath = resolve(filepath);
      const stats = await stat(absolutePath);

      return {
        exists: true,
        path: absolutePath,
        size: stats.size,
        modified: stats.mtime,
        isDirectory: stats.isDirectory(),
      };
    } catch {
      return { exists: false };
    }
  }

  clearHistory() {
    // Clean up backup files
    this.history.forEach((op) => {
      if (op.backup && existsSync(op.backup)) {
        unlink(op.backup).catch(() => {});
      }
    });

    this.history = [];
  }
}
