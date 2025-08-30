import { describe, test } from 'node:test';
import assert from 'node:assert';
import { Config } from '../../lib/config.js';
import { mkdtemp, rm } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

describe('Config', () => {
  test('should return default configuration', async () => {
    const config = await Config.getDefault();

    assert.strictEqual(config.version, '1.0.0');
    assert.strictEqual(config.defaultModel, 'anthropic/claude-3.5-sonnet');
    assert.strictEqual(config.theme, 'auto');
    assert.strictEqual(config.settings.costWarnings, true);
    assert.strictEqual(config.settings.costWarningThreshold, 1.0);
  });

  test('should detect missing config file', async () => {
    const exists = await Config.exists();
    assert.strictEqual(typeof exists, 'boolean');
  });

  test('should save and load configuration', async () => {
    // Create temp directory for testing
    const tempDir = await mkdtemp(join(tmpdir(), 'fffloyd-test-'));
    const originalPath = Config.configPath;
    Config.configPath = join(tempDir, 'config.json');

    try {
      const testConfig = {
        version: '1.0.0',
        apiKey: 'sk-or-test-key',
        defaultModel: 'test-model',
        theme: 'dark',
        settings: {
          costWarnings: false,
        },
        stats: {
          totalTokens: 100,
        },
      };

      await Config.save(testConfig);
      const loaded = await Config.load();

      assert.strictEqual(loaded.version, testConfig.version);
      assert.strictEqual(loaded.apiKey, testConfig.apiKey);
      assert.strictEqual(loaded.defaultModel, testConfig.defaultModel);
      assert.strictEqual(loaded.theme, testConfig.theme);
    } finally {
      // Cleanup
      Config.configPath = originalPath;
      await rm(tempDir, { recursive: true, force: true });
    }
  });
});
