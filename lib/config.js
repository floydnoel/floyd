import { homedir } from 'os';
import { dirname, join } from 'path';
import { chmod, mkdir, readFile, writeFile } from 'fs/promises';
import { existsSync } from 'fs';

export class Config {
  static configPath = join(homedir(), '.fffloyd', 'config.json');
  static configDir = dirname(this.configPath);

  static async exists() {
    return existsSync(this.configPath);
  }

  static async load() {
    try {
      const content = await readFile(this.configPath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      if (error.code === 'ENOENT') {
        return null;
      }
      throw error;
    }
  }

  static async save(config) {
    await mkdir(this.configDir, { recursive: true, mode: 0o700 });

    const sanitized = {
      ...config,
      stats: {
        ...config.stats,
        lastUsed: new Date().toISOString(),
      },
    };

    await writeFile(this.configPath, JSON.stringify(sanitized, null, 2));
    await chmod(this.configPath, 0o600);
  }

  static async getDefault() {
    return {
      version: '1.0.0',
      apiKey: '',
      defaultModel: 'qwen/qwen3-coder:free',
      modelFallbacks: [
        'deepseek/deepseek-chat-v3.1:free',
        'openai/gpt-oss-120b:free',
        'qwen/qwen3-30b-a3b:free',
      ],
      theme: 'auto',
      settings: {
        costWarnings: true,
        costWarningThreshold: 1.0,
        showTokenCount: false,
        streamResponse: true,
        saveHistory: true,
        historyLimit: 10000,
      },
      stats: {
        totalTokens: 0,
        totalCost: 0,
        sessionsCount: 0,
        lastUsed: new Date().toISOString(),
      },
    };
  }

  static async init() {
    const existing = await this.load();
    if (existing) return existing;

    const defaultConfig = await this.getDefault();
    await this.save(defaultConfig);
    return defaultConfig;
  }
}
