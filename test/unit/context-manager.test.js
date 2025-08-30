import { describe, test } from 'node:test';
import assert from 'node:assert';
import { ContextManager } from '../../lib/context-manager.js';

describe('ContextManager', () => {
  test('should add messages to context', () => {
    const manager = new ContextManager();

    manager.addMessage('user', 'Hello');
    manager.addMessage('assistant', 'Hi there!');

    const messages = manager.getMessages();
    assert.strictEqual(messages.length, 2);
    assert.strictEqual(messages[0].role, 'user');
    assert.strictEqual(messages[0].content, 'Hello');
    assert.strictEqual(messages[1].role, 'assistant');
    assert.strictEqual(messages[1].content, 'Hi there!');
  });

  test('should estimate tokens correctly', () => {
    const manager = new ContextManager();

    // Rough estimation: ~4 characters per token
    const tokens = manager.estimateTokens('Hello world');
    assert.strictEqual(tokens, Math.ceil(11 / 4)); // 3 tokens
  });

  test('should track token usage', () => {
    const manager = new ContextManager(1000);

    manager.addMessage('user', 'Test message'); // ~3 tokens
    const stats = manager.getStats();

    assert.strictEqual(stats.messageCount, 1);
    assert.ok(stats.currentTokens > 0);
    assert.strictEqual(stats.maxTokens, 1000);
    assert.ok(stats.usage >= 0 && stats.usage <= 100);
  });

  test('should export and import messages', () => {
    const manager = new ContextManager();

    manager.addMessage('user', 'Question');
    manager.addMessage('assistant', 'Answer');

    const exported = manager.export();
    assert.strictEqual(typeof exported, 'string');

    const newManager = new ContextManager();
    const success = newManager.import(exported);

    assert.strictEqual(success, true);
    assert.strictEqual(newManager.getMessages().length, 2);
  });

  test('should clear context', () => {
    const manager = new ContextManager();

    manager.addMessage('user', 'Test');
    assert.strictEqual(manager.getMessages().length, 1);

    manager.clear();
    assert.strictEqual(manager.getMessages().length, 0);
    assert.strictEqual(manager.currentTokens, 0);
  });

  test('should handle invalid import data', () => {
    const manager = new ContextManager();

    const success = manager.import('invalid json');
    assert.strictEqual(success, false);
  });
});
