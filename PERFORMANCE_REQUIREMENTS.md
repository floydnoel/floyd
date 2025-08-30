# Performance Requirements - High FPS CLI

## Core Performance Targets

### Response Time & Frame Rate

- **60+ FPS rendering** (< 16ms per frame) for all animations and updates
- **Instant feedback** (< 50ms) for keystroke response
- **< 100ms** for simple operations (file read, small edits)
- **< 300ms** for complex operations (large file processing)
- **Zero perceptible lag** during typing and navigation

### Resource Usage

- **< 20MB baseline memory** (idle state)
- **< 50MB active memory** during normal operations
- **< 1% CPU usage** when idle
- **< 10% CPU usage** during active typing
- **< 25% CPU usage** during file operations
- **Zero memory leaks** over extended sessions

### Startup Performance

- **< 30ms cold start** time
- **< 10ms warm start** time
- **No blocking operations** during initialization
- **Lazy loading** of non-critical components

## Implementation Strategies

### Input Handling

```javascript
// Debounced input processing for smooth typing
class InputHandler {
  constructor() {
    this.inputBuffer = [];
    this.frameTime = 16; // 60 FPS
    this.lastFrame = 0;
  }

  processInput() {
    const now = Date.now();
    if (now - this.lastFrame < this.frameTime) {
      return setImmediate(() => this.processInput());
    }

    // Process buffered inputs in batch
    while (this.inputBuffer.length > 0) {
      const input = this.inputBuffer.shift();
      this.handleInput(input);
    }

    this.lastFrame = now;
  }
}
```

### Rendering Optimizations

```javascript
// Virtual terminal buffer for flicker-free updates
class TerminalRenderer {
  constructor() {
    this.buffer = [];
    this.dirty = false;
    this.rafId = null;
  }

  write(text) {
    this.buffer.push(text);
    this.dirty = true;
    this.scheduleRender();
  }

  scheduleRender() {
    if (this.rafId) return;

    this.rafId = setImmediate(() => {
      this.render();
      this.rafId = null;
    });
  }

  render() {
    if (!this.dirty) return;

    // Batch all writes into single stdout write
    const output = this.buffer.join('');
    process.stdout.write(output);

    this.buffer = [];
    this.dirty = false;
  }
}
```

### Memory Management

```javascript
// Object pooling for frequently created objects
class ObjectPool {
  constructor(factory, reset, maxSize = 100) {
    this.factory = factory;
    this.reset = reset;
    this.pool = [];
    this.maxSize = maxSize;
  }

  acquire() {
    return this.pool.pop() || this.factory();
  }

  release(obj) {
    if (this.pool.length < this.maxSize) {
      this.reset(obj);
      this.pool.push(obj);
    }
  }
}

// String builder for efficient concatenation
class StringBuilder {
  constructor() {
    this.chunks = [];
    this.length = 0;
  }

  append(str) {
    this.chunks.push(str);
    this.length += str.length;
    return this;
  }

  toString() {
    const result = this.chunks.join('');
    this.clear();
    return result;
  }

  clear() {
    this.chunks = [];
    this.length = 0;
  }
}
```

### File Operations

```javascript
// Streaming with backpressure handling
async function processLargeFile(opts) {
  const { filePath, processor } = opts;
  const stream = createReadStream(filePath, {
    highWaterMark: 16 * 1024, // 16KB chunks
    encoding: 'utf8',
  });

  const rl = createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let lineBuffer = [];
  const BATCH_SIZE = 1000;

  for await (const line of rl) {
    lineBuffer.push(line);

    if (lineBuffer.length >= BATCH_SIZE) {
      await processor({ lines: lineBuffer });
      lineBuffer = [];

      // Yield to event loop to maintain responsiveness
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  if (lineBuffer.length > 0) {
    await processor({ lines: lineBuffer });
  }
}
```

## Critical Performance Paths

### 1. Keystroke to Screen (< 16ms)

```
User Input → Input Buffer → Process → Render Buffer → Screen
```

- No synchronous I/O
- No blocking operations
- Batch rendering updates

### 2. File Read to Display (< 100ms)

```
File System → Stream → Parse → Cache → Display
```

- Stream large files
- Progressive rendering
- Smart caching

### 3. AI Response Streaming (< 200ms first token)

```
Request → Stream → Parse → Buffer → Progressive Display
```

- Stream parsing
- Incremental rendering
- Non-blocking updates

## Performance Anti-Patterns to Avoid

### NEVER Do

- ❌ Synchronous file operations (`fs.readFileSync`)
- ❌ Blocking loops without yielding
- ❌ Unbounded array growth
- ❌ String concatenation in loops
- ❌ Excessive object creation in hot paths
- ❌ Deep recursion without tail call optimization
- ❌ Polling instead of events
- ❌ Unnecessary JSON.parse/stringify

### ALWAYS Do

- ✅ Use streams for large data
- ✅ Batch operations when possible
- ✅ Implement backpressure handling
- ✅ Pool frequently used objects
- ✅ Use `setImmediate` to yield to event loop
- ✅ Profile before optimizing
- ✅ Cache computed results
- ✅ Use appropriate data structures

## Benchmarking Requirements

### Performance Tests

```javascript
import { performance } from 'perf_hooks';

function benchmark(name, fn) {
  const start = performance.now();
  const result = fn();
  const end = performance.now();

  console.log(`${name}: ${(end - start).toFixed(2)}ms`);

  // Assert performance requirements
  assert(end - start < 100, `${name} exceeded 100ms limit`);

  return result;
}
```

### Continuous Monitoring

- Track performance metrics in CI/CD
- Fail builds if performance degrades > 10%
- Monitor memory usage over time
- Profile CPU usage patterns

## Terminal Optimization

### ANSI Escape Sequences

```javascript
// Efficient cursor movement
const cursor = {
  up: (n = 1) => `\x1b[${n}A`,
  down: (n = 1) => `\x1b[${n}B`,
  forward: (n = 1) => `\x1b[${n}C`,
  back: (n = 1) => `\x1b[${n}D`,
  hide: () => '\x1b[?25l',
  show: () => '\x1b[?25h',
  save: () => '\x1b[s',
  restore: () => '\x1b[u',
  clear: () => '\x1b[2J\x1b[H',
};

// Minimize redraws
class SmartRenderer {
  constructor() {
    this.lastContent = '';
  }

  render(content) {
    if (content === this.lastContent) return;

    // Calculate minimal diff
    const diff = this.calculateDiff(this.lastContent, content);
    this.applyDiff(diff);

    this.lastContent = content;
  }
}
```

## Resource Limits

### Hard Limits

- **Max memory**: 100MB (kill if exceeded)
- **Max CPU time**: 5 seconds for single operation
- **Max file size**: 10MB for in-memory operations
- **Max buffer size**: 1MB for streaming buffers

### Soft Limits (Warnings)

- Memory > 50MB: Log warning
- CPU > 50%: Throttle operations
- Response time > 500ms: Show progress indicator

## Platform-Specific Optimizations

### macOS

- Use `fs.watch` with FSEvents
- Leverage Grand Central Dispatch patterns
- Optimize for Metal rendering

### Linux

- Use `inotify` for file watching
- Leverage `epoll` for I/O
- Optimize for X11/Wayland

### Windows

- Use `ReadDirectoryChangesW` for file watching
- Leverage IOCP for async I/O
- Optimize for Windows Terminal

## Profiling Strategy

### Development Profiling

```bash
# CPU profiling
node --inspect --cpu-prof index.js

# Memory profiling
node --inspect --heap-prof index.js

# Trace events
node --trace-events-enabled index.js
```

### Production Monitoring

```javascript
// Built-in performance monitoring
import { performance, PerformanceObserver } from 'perf_hooks';

const obs = new PerformanceObserver((items) => {
  items.getEntries().forEach((entry) => {
    if (entry.duration > 100) {
      console.warn(`Slow operation: ${entry.name} took ${entry.duration}ms`);
    }
  });
});

obs.observe({ entryTypes: ['measure'] });

// Track critical operations
performance.mark('operation-start');
// ... operation code ...
performance.mark('operation-end');
performance.measure('operation', 'operation-start', 'operation-end');
```

## Success Criteria

### Must Have

- ✅ 60 FPS for all animations
- ✅ < 50ms keystroke latency
- ✅ < 30ms startup time
- ✅ < 20MB idle memory
- ✅ Zero memory leaks

### Should Have

- ✅ < 100ms for 95% of operations
- ✅ < 10% CPU during active use
- ✅ Smooth scrolling at 60 FPS
- ✅ Progressive rendering for large outputs

### Nice to Have

- ✅ 120 FPS support for high-refresh displays
- ✅ < 10MB idle memory
- ✅ Hardware acceleration where available
