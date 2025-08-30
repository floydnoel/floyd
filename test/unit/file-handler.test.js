import { describe, test } from 'node:test';
import assert from 'node:assert';
import { FileHandler } from '../../lib/file-handler.js';
import { mkdtemp, readFile, rm, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { join } from 'path';

describe('FileHandler', () => {
  let tempDir;
  let handler;

  test.beforeEach(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'fffloyd-test-'));
    handler = new FileHandler();
    process.chdir(tempDir);
  });

  test.afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  test('should read existing file', async () => {
    const testFile = join(tempDir, 'test.txt');
    await writeFile(testFile, 'Hello World');

    const result = await handler.read('test.txt');

    assert.strictEqual(result.success, true);
    assert.strictEqual(result.content, 'Hello World');
  });

  test('should handle non-existent file', async () => {
    const result = await handler.read('nonexistent.txt');

    assert.strictEqual(result.success, false);
    assert.ok(result.error);
  });

  test('should write new file atomically', async () => {
    const result = await handler.write('new.txt', 'New content');

    assert.strictEqual(result.success, true);

    const content = await readFile(join(tempDir, 'new.txt'), 'utf8');
    assert.strictEqual(content, 'New content');
  });

  test('should create backup before overwriting', async () => {
    const testFile = 'test.txt';
    await writeFile(join(tempDir, testFile), 'Original');

    const result = await handler.write(testFile, 'Modified');

    assert.strictEqual(result.success, true);
    assert.strictEqual(handler.history.length, 1);
    assert.ok(handler.history[0].backup);
  });

  test('should undo last operation', async () => {
    const testFile = 'test.txt';
    await writeFile(join(tempDir, testFile), 'Original');

    await handler.write(testFile, 'Modified');
    const content1 = await readFile(join(tempDir, testFile), 'utf8');
    assert.strictEqual(content1, 'Modified');

    const undoResult = await handler.undo();
    assert.strictEqual(undoResult.success, true);

    const content2 = await readFile(join(tempDir, testFile), 'utf8');
    assert.strictEqual(content2, 'Original');
  });

  test('should validate paths to prevent traversal', async () => {
    assert.rejects(async () => await handler.read('../../../etc/passwd'), /Access denied/);
  });

  test('should get file info', async () => {
    const testFile = join(tempDir, 'test.txt');
    await writeFile(testFile, 'Content');

    const info = await handler.getFileInfo('test.txt');

    assert.strictEqual(info.exists, true);
    assert.strictEqual(info.size, 7);
    assert.strictEqual(info.isDirectory, false);
  });

  test('should handle file info for non-existent file', async () => {
    const info = await handler.getFileInfo('nonexistent.txt');
    assert.strictEqual(info.exists, false);
  });
});
