# fffloyd CLI - Testing Strategy

## Testing Philosophy

fffloyd uses Node.js's built-in test runner (stable in v24) exclusively. No external testing frameworks are needed or desired. Tests should be fast, focused, and maintainable.

## Test Structure

### Test Organization

```
test/
├── unit/
│   ├── cli.test.js         # CLI interface tests
│   ├── commands.test.js    # Command processing tests
│   ├── context.test.js     # Context management tests
│   ├── files.test.js       # File operation tests
│   └── utils.test.js       # Utility function tests
├── integration/
│   ├── ai.test.js          # AI integration tests
│   ├── workflow.test.js    # End-to-end workflows
│   └── terminal.test.js    # Terminal interaction tests
├── performance/
│   ├── memory.test.js      # Memory usage tests
│   ├── speed.test.js       # Response time tests
│   └── stress.test.js      # Load testing
└── fixtures/
    ├── sample-code/        # Test code files
    └── mock-responses/     # AI response mocks
```

## Testing Patterns

### Basic Test Structure

```javascript
import { test, describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { CLI } from '../lib/cli.js';

describe('CLI Interface', () => {
  let cli;

  before(async () => {
    cli = new CLI({ testMode: true });
  });

  after(async () => {
    await cli.cleanup();
  });

  it('should initialize with correct defaults', () => {
    assert.equal(cli.prompt, '> ');
    assert.equal(cli.historySize, 10000);
  });

  it('should process natural language input', async () => {
    const result = await cli.process('create a function');
    assert.ok(result.includes('function'));
  });
});
```

### Mocking with Built-in Tools

```javascript
import { mock } from 'node:test';

test('AI provider handles rate limiting', async (t) => {
  const aiProvider = new AIProvider();

  // Mock the API call
  const mockComplete = t.mock.fn(async () => {
    throw { status: 429, message: 'Rate limited' };
  });

  t.mock.method(aiProvider.client, 'complete', mockComplete);

  // Should retry with backoff
  const result = await aiProvider.complete('test prompt');

  assert.equal(mockComplete.mock.calls.length, 2);
});
```

### Snapshot Testing

```javascript
test('context compression maintains key information', async (t) => {
  const context = new ContextManager();

  // Add messages
  context.addMessage('user', 'create a React component');
  context.addMessage('assistant', 'Here is the component...');

  // Compress
  const compressed = context.compress();

  // Snapshot test
  await t.test('snapshot', async (t) => {
    t.snapshot(compressed);
  });
});
```

## Unit Tests

### CLI Tests (`test/unit/cli.test.js`)

```javascript
describe('CLI', () => {
  describe('input handling', () => {
    it('preserves readline keybindings', async () => {
      const cli = new CLI();
      assert.ok(cli.rl.terminal);
      assert.equal(cli.rl._prompt, '> ');
    });

    it('handles empty input gracefully', async () => {
      const cli = new CLI();
      const result = await cli.process('');
      assert.equal(result, null);
    });

    it('routes slash commands correctly', async () => {
      const cli = new CLI();
      const spy = mock.fn();
      cli.commands.set('/test', spy);

      await cli.process('/test arg1 arg2');
      assert.equal(spy.mock.calls.length, 1);
      assert.deepEqual(spy.mock.calls[0].arguments[0], ['arg1', 'arg2']);
    });
  });

  describe('history management', () => {
    it('saves command history', async () => {
      const cli = new CLI();
      await cli.process('test command');
      assert.ok(cli.rl.history.includes('test command'));
    });

    it('removes duplicate history entries', () => {
      const cli = new CLI();
      cli.rl.history.push('duplicate', 'other', 'duplicate');
      cli.removeDuplicates();
      assert.equal(cli.rl.history.filter((h) => h === 'duplicate').length, 1);
    });
  });
});
```

### Context Management Tests (`test/unit/context.test.js`)

```javascript
describe('ContextManager', () => {
  describe('token tracking', () => {
    it('estimates tokens correctly', () => {
      const ctx = new ContextManager();
      const tokens = ctx.estimateTokens('Hello world');
      assert.ok(tokens >= 2 && tokens <= 4);
    });

    it('tracks cumulative tokens', () => {
      const ctx = new ContextManager();
      ctx.addMessage('user', 'test');
      ctx.addMessage('assistant', 'response');
      assert.ok(ctx.currentTokens > 0);
    });

    it('auto-compresses at 80% capacity', () => {
      const ctx = new ContextManager();
      ctx.maxTokens = 100;

      // Fill to 85%
      while (ctx.currentTokens < 85) {
        ctx.addMessage('user', 'x'.repeat(20));
      }

      assert.ok(ctx.currentTokens < 80);
    });
  });

  describe('compression', () => {
    it('preserves key information during compression', () => {
      const ctx = new ContextManager();
      ctx.addMessage('user', 'important: keep this');
      ctx.addMessage('user', 'not important');

      ctx.compress('keep important');

      assert.ok(ctx.messages[0].content.includes('keep this'));
    });
  });

  describe('visualization', () => {
    it('creates accurate context usage bar', () => {
      const ctx = new ContextManager();
      ctx.currentTokens = 5000;
      ctx.maxTokens = 10000;

      const viz = ctx.visualize();
      assert.equal(viz.percentage, '50.0');
      assert.ok(viz.bar.includes('█'.repeat(25)));
    });
  });
});
```

### File Operations Tests (`test/unit/files.test.js`)

```javascript
import { tmpdir } from 'os';
import { join } from 'path';
import { mkdtemp, rm } from 'fs/promises';

describe('FileManager', () => {
  let tempDir;
  let files;

  before(async () => {
    tempDir = await mkdtemp(join(tmpdir(), 'fffloyd-test-'));
    files = new FileManager();
  });

  after(async () => {
    await rm(tempDir, { recursive: true });
  });

  describe('atomic writes', () => {
    it('writes files atomically', async () => {
      const path = join(tempDir, 'test.txt');
      await files.write(path, 'content');

      const content = await files.read(path);
      assert.equal(content, 'content');
    });

    it('creates backup for undo', async () => {
      const path = join(tempDir, 'undo.txt');
      await files.write(path, 'original');
      await files.write(path, 'modified');

      assert.equal(files.undo.history.length, 1);
      assert.equal(files.undo.history[0].oldContent, 'original');
    });
  });

  describe('streaming', () => {
    it('handles large files with streaming', async () => {
      const path = join(tempDir, 'large.txt');
      const content = 'line\n'.repeat(10000);
      await writeFile(path, content);

      let lineCount = 0;
      await files.streamLargeFile(path, () => lineCount++);

      assert.ok(lineCount > 0);
    });
  });
});
```

## Integration Tests

### AI Integration Tests (`test/integration/ai.test.js`)

```javascript
describe('AI Integration', () => {
  it('handles streaming responses', async () => {
    const ai = new AIHandler({ apiKey: 'test' });

    // Mock stream
    const mockStream = async function* () {
      yield { type: 'content_block_delta', delta: { text: 'Hello' } };
      yield { type: 'content_block_delta', delta: { text: ' world' } };
    };

    const result = await ai.processStream(mockStream());
    assert.equal(result, 'Hello world');
  });

  it('retries on rate limiting', async () => {
    const ai = new AIHandler({ apiKey: 'test' });
    let attempts = 0;

    ai.client.complete = async () => {
      attempts++;
      if (attempts === 1) {
        throw { status: 429 };
      }
      return 'success';
    };

    const result = await ai.complete('test');
    assert.equal(attempts, 2);
    assert.equal(result, 'success');
  });
});
```

### Workflow Tests (`test/integration/workflow.test.js`)

```javascript
describe('End-to-End Workflows', () => {
  it('completes a full coding task', async () => {
    const cli = new CLI({ testMode: true });

    // Simulate user workflow
    await cli.process('create a function to calculate fibonacci');
    assert.ok(cli.context.messages.length > 0);

    await cli.process('add memoization');
    assert.ok(
      cli.context.messages.some((m) => m.content.includes('memo') || m.content.includes('cache'))
    );

    // Check context usage
    const viz = cli.context.visualize();
    assert.ok(parseFloat(viz.percentage) < 100);
  });

  it('handles context compression during long session', async () => {
    const cli = new CLI({ testMode: true });

    // Fill context
    for (let i = 0; i < 50; i++) {
      await cli.process(`task ${i}`);
    }

    const beforeTokens = cli.context.currentTokens;
    await cli.process('/compact keep recent tasks');
    const afterTokens = cli.context.currentTokens;

    assert.ok(afterTokens < beforeTokens * 0.5);
  });
});
```

## Performance Tests

### Memory Tests (`test/performance/memory.test.js`)

```javascript
describe('Memory Usage', () => {
  it('maintains stable memory over time', async () => {
    const cli = new CLI();
    const samples = [];

    for (let i = 0; i < 100; i++) {
      await cli.process(`test command ${i}`);

      if (i % 10 === 0) {
        global.gc(); // Requires --expose-gc flag
        samples.push(process.memoryUsage().heapUsed);
      }
    }

    // Memory should not grow linearly
    const growth = samples[samples.length - 1] - samples[0];
    assert.ok(growth < 10 * 1024 * 1024); // Less than 10MB growth
  });

  it('stays under 20MB baseline', () => {
    const usage = process.memoryUsage();
    assert.ok(usage.heapUsed < 20 * 1024 * 1024);
  });
});
```

### Speed Tests (`test/performance/speed.test.js`)

```javascript
import { performance } from 'perf_hooks';

describe('Response Times', () => {
  it('starts up in less than 30ms', async () => {
    const start = performance.now();
    const cli = new CLI();
    const duration = performance.now() - start;

    assert.ok(duration < 30);
  });

  it('processes commands in less than 50ms', async () => {
    const cli = new CLI();

    const start = performance.now();
    await cli.process('/help');
    const duration = performance.now() - start;

    assert.ok(duration < 50);
  });

  it('maintains 60 FPS rendering', async () => {
    const renderer = new TerminalRenderer();
    const frames = [];

    for (let i = 0; i < 60; i++) {
      const start = performance.now();
      renderer.render();
      frames.push(performance.now() - start);
    }

    const avg = frames.reduce((a, b) => a + b) / frames.length;
    assert.ok(avg < 16.67); // 60 FPS = 16.67ms per frame
  });
});
```

## Test Helpers

### Mock AI Provider

```javascript
export class MockAIProvider {
  constructor() {
    this.responses = new Map();
  }

  setResponse(prompt, response) {
    this.responses.set(prompt, response);
  }

  async complete(prompt) {
    const response = this.responses.get(prompt) || 'Default response';
    return response;
  }
}
```

### Test Utilities

```javascript
export async function createTestEnvironment() {
  const tempDir = await mkdtemp(join(tmpdir(), 'fffloyd-test-'));

  return {
    tempDir,
    cleanup: async () => {
      await rm(tempDir, { recursive: true });
    },
  };
}

export function captureOutput() {
  const original = process.stdout.write;
  const output = [];

  process.stdout.write = (chunk) => {
    output.push(chunk);
  };

  return {
    output,
    restore: () => {
      process.stdout.write = original;
    },
  };
}
```

## Running Tests

### Basic Commands

```bash
# Run all tests
npm test

# Run specific test file
node --test test/unit/cli.test.js

# Run tests in watch mode
npm run test:watch

# Run with coverage
npm run test:coverage

# Run performance tests with GC exposed
node --expose-gc --test test/performance/
```

### Test Configuration

```json
// package.json scripts
{
  "scripts": {
    "test": "node --test test/**/*.test.js",
    "test:unit": "node --test test/unit/*.test.js",
    "test:integration": "node --test test/integration/*.test.js",
    "test:performance": "node --expose-gc --test test/performance/*.test.js",
    "test:watch": "node --test --watch test/**/*.test.js",
    "test:coverage": "node --test --experimental-test-coverage test/**/*.test.js"
  }
}
```

## Coverage Requirements

### Minimum Coverage Targets

- **Overall**: 80%
- **Core modules**: 90%
- **Critical paths**: 95%
- **Error handling**: 100%

### Coverage Reports

```bash
# Generate coverage report
npm run test:coverage

# Expected output format
# ✓ cli.test.js (8ms)
# ✓ context.test.js (12ms)
#
# Coverage Report:
# File          | % Stmts | % Branch | % Funcs | % Lines |
# --------------|---------|----------|---------|---------|
# lib/cli.js    |   92.3  |   88.5   |   95.0  |   91.8  |
# lib/context.js|   89.7  |   85.2   |   92.3  |   89.1  |
```

## CI/CD Integration

### GitHub Actions Workflow

```yaml
name: Tests
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [24.x]

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: ${{ matrix.node-version }}

      - run: npm ci
      - run: npm test
      - run: npm run test:coverage

      - name: Performance Tests
        run: npm run test:performance
```

## Best Practices

### Test Writing Guidelines

1. **Test behavior, not implementation**
   - Focus on what the code does, not how

2. **Keep tests fast**
   - Mock external dependencies
   - Use small data sets
   - Avoid real network calls

3. **Make tests readable**
   - Clear test names
   - Arrange-Act-Assert pattern
   - Minimal setup

4. **Test edge cases**
   - Empty inputs
   - Large inputs
   - Invalid inputs
   - Concurrent operations

5. **Maintain test isolation**
   - Clean up after each test
   - Don't depend on test order
   - Reset global state

### Common Testing Patterns

```javascript
// Testing async errors
it('handles errors gracefully', async () => {
  await assert.rejects(async () => await cli.process('/invalid'), { message: /Unknown command/ });
});

// Testing events
it('emits events correctly', async () => {
  const events = [];
  cli.on('command', (e) => events.push(e));

  await cli.process('/help');
  assert.equal(events.length, 1);
  assert.equal(events[0].command, '/help');
});

// Testing with timeouts
it('completes within timeout', async () => {
  const promise = cli.process('complex task');
  const timeout = new Promise((_, reject) => setTimeout(() => reject(new Error('Timeout')), 1000));

  await Promise.race([promise, timeout]);
});
```
