import { createHash } from 'crypto';
import { mkdir, readFile, readdir, stat, unlink, writeFile } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';
import { existsSync } from 'fs';

/**
 * Response caching for AI completions
 */
export class ResponseCache {
  constructor(options = {}) {
    this.cacheDir = options.cacheDir || join(homedir(), '.fffloyd', 'cache');
    this.maxCacheSize = options.maxCacheSize || 50 * 1024 * 1024; // 50MB
    this.maxAge = options.maxAge || 7 * 24 * 60 * 60 * 1000; // 7 days
    this.enabled = options.enabled !== false;
    this.stats = {
      hits: 0,
      misses: 0,
      saves: 0,
    };
  }

  /**
   * Initialize cache directory
   */
  async init() {
    if (!this.enabled) return;

    try {
      await mkdir(this.cacheDir, { recursive: true, mode: 0o700 });
      await this.cleanup();
    } catch (error) {
      console.error('Failed to initialize cache:', error.message);
      this.enabled = false;
    }
  }

  /**
   * Generate cache key from messages and options
   */
  getCacheKey(messages, options = {}) {
    const data = {
      messages: messages.map((m) => ({ role: m.role, content: m.content })),
      model: options.model,
      temperature: options.temperature,
      maxTokens: options.maxTokens,
    };

    const hash = createHash('sha256');
    hash.update(JSON.stringify(data));
    return hash.digest('hex');
  }

  /**
   * Get cached response
   */
  async get(messages, options = {}) {
    if (!this.enabled) return null;

    const key = this.getCacheKey(messages, options);
    const cachePath = join(this.cacheDir, `${key}.json`);

    try {
      if (!existsSync(cachePath)) {
        this.stats.misses++;
        return null;
      }

      const stats = await stat(cachePath);
      const age = Date.now() - stats.mtime.getTime();

      // Check if cache is expired
      if (age > this.maxAge) {
        await unlink(cachePath);
        this.stats.misses++;
        return null;
      }

      const content = await readFile(cachePath, 'utf8');
      const cached = JSON.parse(content);

      this.stats.hits++;

      return {
        ...cached,
        fromCache: true,
        cacheAge: age,
      };
    } catch {
      this.stats.misses++;
      return null;
    }
  }

  /**
   * Save response to cache
   */
  async set(messages, options, response) {
    if (!this.enabled) return;

    const key = this.getCacheKey(messages, options);
    const cachePath = join(this.cacheDir, `${key}.json`);

    try {
      const data = {
        response,
        timestamp: Date.now(),
        model: options.model,
      };

      await writeFile(cachePath, JSON.stringify(data, null, 2));
      await chmod(cachePath, 0o600);

      this.stats.saves++;

      // Trigger cleanup if needed
      if (this.stats.saves % 10 === 0) {
        this.cleanup().catch(() => {});
      }
    } catch {
      // Silently fail - caching is optional
    }
  }

  /**
   * Clean up old or oversized cache
   */
  async cleanup() {
    if (!this.enabled) return;

    try {
      const files = await readdir(this.cacheDir);
      const fileStats = [];

      for (const file of files) {
        if (!file.endsWith('.json')) continue;

        const filePath = join(this.cacheDir, file);
        const stats = await stat(filePath);

        fileStats.push({
          path: filePath,
          size: stats.size,
          mtime: stats.mtime.getTime(),
        });
      }

      // Sort by modification time (oldest first)
      fileStats.sort((a, b) => a.mtime - b.mtime);

      let totalSize = fileStats.reduce((sum, f) => sum + f.size, 0);
      const now = Date.now();

      // Remove expired and oversized files
      for (const file of fileStats) {
        const age = now - file.mtime;

        if (age > this.maxAge || totalSize > this.maxCacheSize) {
          await unlink(file.path);
          totalSize -= file.size;
        }
      }
    } catch {
      // Silently fail - cleanup is optional
    }
  }

  /**
   * Clear entire cache
   */
  async clear() {
    if (!this.enabled) return;

    try {
      const files = await readdir(this.cacheDir);

      for (const file of files) {
        if (file.endsWith('.json')) {
          await unlink(join(this.cacheDir, file));
        }
      }

      this.stats = {
        hits: 0,
        misses: 0,
        saves: 0,
      };
    } catch {
      // Silently fail
    }
  }

  /**
   * Get cache statistics
   */
  getStats() {
    const hitRate =
      this.stats.hits + this.stats.misses > 0
        ? ((this.stats.hits / (this.stats.hits + this.stats.misses)) * 100).toFixed(1)
        : 0;

    return {
      ...this.stats,
      hitRate: `${hitRate}%`,
      enabled: this.enabled,
    };
  }

  /**
   * Format stats for display
   */
  formatStats() {
    const stats = this.getStats();

    return [
      'Cache Statistics:',
      `  Status: ${stats.enabled ? 'Enabled' : 'Disabled'}`,
      `  Hits: ${stats.hits}`,
      `  Misses: ${stats.misses}`,
      `  Hit Rate: ${stats.hitRate}`,
      `  Saved: ${stats.saves}`,
    ].join('\n');
  }
}

// Helper function for file permissions (missing import)
async function chmod(path, mode) {
  const { chmod: fsChmod } = await import('fs/promises');
  return fsChmod(path, mode);
}
