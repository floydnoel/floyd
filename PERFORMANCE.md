# fffloyd CLI - Performance Guide

## Performance Targets

### Core Metrics

- **Startup Time**: < 30ms cold, < 10ms warm
- **Keystroke Latency**: < 50ms (60+ FPS)
- **Memory Usage**: < 20MB idle, < 50MB active
- **CPU Usage**: < 1% idle, < 10% typing, < 25% file operations
- **Frame Rate**: 60+ FPS for all rendering
- **Zero Memory Leaks**: Stable over 24+ hour sessions

## Implementation Strategies

### 1. Input Handling Optimization

#### Keystroke Buffering

```javascript
class InputHandler {
  constructor() {
    this.buffer = [];
    this.frameTime = 16; // 60 FPS = 16.67ms per frame
    this.processing = false;
  }

  handleKeystroke(key) {
    this.buffer.push(key);
    if (!this.processing) {
      this.scheduleProcessing();
    }
  }

  scheduleProcessing() {
    this.processing = true;
    setImmediate(() => {
      this.processBatch();
      this.processing = false;
    });
  }

  processBatch() {
    while (this.buffer.length > 0) {
      const key = this.buffer.shift();
      this.processKey(key);
    }
  }
}
```

### 2. Render Optimization

#### Virtual Terminal Buffer

```javascript
class TerminalRenderer {
  constructor() {
    this.virtualBuffer = [];
    this.screenBuffer = [];
    this.dirty = false;
  }

  write(text) {
    this.virtualBuffer.push(text);
    this.dirty = true;
    this.scheduleRender();
  }

  scheduleRender() {
    if (this.renderScheduled) return;

    this.renderScheduled = true;
    setImmediate(() => {
      this.render();
      this.renderScheduled = false;
    });
  }

  render() {
    if (!this.dirty) return;

    // Calculate minimal diff
    const changes = this.diff(this.screenBuffer, this.virtualBuffer);

    // Apply only changes
    changes.forEach((change) => {
      this.applyChange(change);
    });

    this.screenBuffer = [...this.virtualBuffer];
    this.dirty = false;
  }
}
```

#### Smart Diffing

```javascript
function calculateDiff(oldBuffer, newBuffer) {
  const changes = [];
  const maxLen = Math.max(oldBuffer.length, newBuffer.length);

  for (let i = 0; i < maxLen; i++) {
    if (oldBuffer[i] !== newBuffer[i]) {
      changes.push({
        line: i,
        old: oldBuffer[i],
        new: newBuffer[i],
      });
    }
  }

  return changes;
}
```

### 3. Memory Management

#### Object Pooling

```javascript
class ObjectPool {
  constructor(factory, reset, maxSize = 100) {
    this.factory = factory;
    this.reset = reset;
    this.pool = [];
    this.maxSize = maxSize;
    this.created = 0;
    this.reused = 0;
  }

  acquire() {
    if (this.pool.length > 0) {
      this.reused++;
      return this.pool.pop();
    }
    this.created++;
    return this.factory();
  }

  release(obj) {
    if (this.pool.length < this.maxSize) {
      this.reset(obj);
      this.pool.push(obj);
    }
  }

  stats() {
    return {
      poolSize: this.pool.length,
      created: this.created,
      reused: this.reused,
      reuseRate: (this.reused / (this.created + this.reused)) * 100,
    };
  }
}

// Usage
const messagePool = new ObjectPool(
  () => ({ role: '', content: '', tokens: 0 }),
  (msg) => {
    msg.role = '';
    msg.content = '';
    msg.tokens = 0;
  },
  50
);
```

#### String Building

```javascript
class StringBuilder {
  constructor(initialCapacity = 1024) {
    this.chunks = [];
    this.length = 0;
  }

  append(str) {
    this.chunks.push(str);
    this.length += str.length;
    return this;
  }

  toString() {
    // Single join is faster than concatenation
    return this.chunks.join('');
  }

  clear() {
    this.chunks = [];
    this.length = 0;
  }
}
```

### 4. File Operations

#### Streaming Large Files

```javascript
async function processLargeFile(path, processor) {
  const stream = createReadStream(path, {
    highWaterMark: 64 * 1024, // 64KB chunks
    encoding: 'utf8',
  });

  const rl = createInterface({
    input: stream,
    crlfDelay: Infinity,
  });

  let batch = [];
  const BATCH_SIZE = 1000;

  for await (const line of rl) {
    batch.push(line);

    if (batch.length >= BATCH_SIZE) {
      await processor(batch);
      batch = [];

      // Yield to event loop
      await new Promise((resolve) => setImmediate(resolve));
    }
  }

  if (batch.length > 0) {
    await processor(batch);
  }
}
```

#### Atomic Writes with Minimal I/O

```javascript
async function atomicWrite(path, content) {
  const tempPath = `${path}.tmp.${process.pid}`;

  try {
    // Write to temp file
    await writeFile(tempPath, content, { flag: 'wx' });

    // Atomic rename
    await rename(tempPath, path);
  } catch (error) {
    // Cleanup on failure
    try {
      await unlink(tempPath);
    } catch {}
    throw error;
  }
}
```

### 5. Context Management

#### Efficient Token Counting

```javascript
class TokenCounter {
  constructor() {
    // Cache for repeated strings
    this.cache = new Map();
    this.cacheHits = 0;
    this.cacheMisses = 0;
  }

  count(text) {
    // Check cache first
    if (this.cache.has(text)) {
      this.cacheHits++;
      return this.cache.get(text);
    }

    // Simple estimation: ~4 chars per token
    const tokens = Math.ceil(text.length / 4);

    // Cache result
    if (this.cache.size < 1000) {
      this.cache.set(text, tokens);
    }

    this.cacheMisses++;
    return tokens;
  }

  getCacheStats() {
    const hitRate = (this.cacheHits / (this.cacheHits + this.cacheMisses)) * 100;
    return { hitRate, size: this.cache.size };
  }
}
```

#### Smart Compression

````javascript
class ContextCompressor {
  compress(messages, instructions) {
    // Priority-based retention
    const priorities = this.calculatePriorities(messages);

    // Keep high-priority messages
    const kept = messages.filter((msg, i) => priorities[i] > 0.5);

    // Summarize low-priority messages
    const summary = this.summarize(messages.filter((msg, i) => priorities[i] <= 0.5));

    return [summary, ...kept];
  }

  calculatePriorities(messages) {
    return messages.map((msg, i) => {
      let priority = 0.5;

      // Recent messages have higher priority
      priority += (i / messages.length) * 0.3;

      // User messages have higher priority
      if (msg.role === 'user') priority += 0.2;

      // Messages with code have higher priority
      if (msg.content.includes('```')) priority += 0.2;

      return Math.min(priority, 1.0);
    });
  }
}
````

### 6. AI Response Streaming

#### Efficient Stream Processing

```javascript
class StreamProcessor {
  constructor() {
    this.buffer = '';
    this.chunkSize = 100; // Characters to buffer before rendering
  }

  async processStream(stream) {
    let result = '';

    for await (const chunk of stream) {
      this.buffer += chunk.delta?.text || '';

      // Render in batches
      if (this.buffer.length >= this.chunkSize) {
        process.stdout.write(this.buffer);
        result += this.buffer;
        this.buffer = '';
      }
    }

    // Flush remaining buffer
    if (this.buffer) {
      process.stdout.write(this.buffer);
      result += this.buffer;
    }

    return result;
  }
}
```

## Performance Monitoring

### Built-in Profiling

```javascript
import { performance, PerformanceObserver } from 'perf_hooks';

class PerformanceMonitor {
  constructor() {
    this.metrics = new Map();

    const obs = new PerformanceObserver((items) => {
      items.getEntries().forEach((entry) => {
        this.recordMetric(entry.name, entry.duration);
      });
    });

    obs.observe({ entryTypes: ['measure'] });
  }

  start(operation) {
    performance.mark(`${operation}-start`);
  }

  end(operation) {
    performance.mark(`${operation}-end`);
    performance.measure(operation, `${operation}-start`, `${operation}-end`);
  }

  recordMetric(name, duration) {
    if (!this.metrics.has(name)) {
      this.metrics.set(name, []);
    }
    this.metrics.get(name).push(duration);

    // Alert on slow operations
    if (duration > 100) {
      console.warn(`Slow operation: ${name} took ${duration.toFixed(2)}ms`);
    }
  }

  getStats(operation) {
    const values = this.metrics.get(operation) || [];
    if (values.length === 0) return null;

    const sorted = values.sort((a, b) => a - b);
    return {
      min: sorted[0],
      max: sorted[sorted.length - 1],
      avg: values.reduce((a, b) => a + b) / values.length,
      p50: sorted[Math.floor(values.length * 0.5)],
      p95: sorted[Math.floor(values.length * 0.95)],
      p99: sorted[Math.floor(values.length * 0.99)],
    };
  }
}
```

### Memory Monitoring

```javascript
class MemoryMonitor {
  constructor() {
    this.baseline = process.memoryUsage();
    this.samples = [];
    this.interval = null;
  }

  start(sampleRate = 1000) {
    this.interval = setInterval(() => {
      const usage = process.memoryUsage();
      this.samples.push({
        timestamp: Date.now(),
        heapUsed: usage.heapUsed,
        heapTotal: usage.heapTotal,
        external: usage.external,
        rss: usage.rss,
      });

      // Keep only last 1000 samples
      if (this.samples.length > 1000) {
        this.samples.shift();
      }

      // Check for memory leaks
      this.checkForLeaks();
    }, sampleRate);
  }

  checkForLeaks() {
    if (this.samples.length < 100) return;

    // Calculate trend over last 100 samples
    const recent = this.samples.slice(-100);
    const trend = this.calculateTrend(recent.map((s) => s.heapUsed));

    // Alert if memory is growing consistently
    if (trend > 1000) {
      // 1KB per sample
      console.warn('Potential memory leak detected');
    }
  }

  calculateTrend(values) {
    // Simple linear regression
    const n = values.length;
    const sumX = (n * (n - 1)) / 2;
    const sumY = values.reduce((a, b) => a + b);
    const sumXY = values.reduce((sum, y, x) => sum + x * y, 0);
    const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

    return (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  }

  stop() {
    if (this.interval) {
      clearInterval(this.interval);
    }
  }

  getReport() {
    const current = process.memoryUsage();
    return {
      current: {
        heapUsed: (current.heapUsed / 1024 / 1024).toFixed(2) + ' MB',
        heapTotal: (current.heapTotal / 1024 / 1024).toFixed(2) + ' MB',
      },
      baseline: {
        heapUsed: (this.baseline.heapUsed / 1024 / 1024).toFixed(2) + ' MB',
      },
      growth: ((current.heapUsed - this.baseline.heapUsed) / 1024 / 1024).toFixed(2) + ' MB',
    };
  }
}
```

## Optimization Techniques

### 1. Lazy Loading

```javascript
class LazyLoader {
  constructor() {
    this.modules = new Map();
  }

  async load(moduleName) {
    if (!this.modules.has(moduleName)) {
      const module = await import(`./${moduleName}.js`);
      this.modules.set(moduleName, module);
    }
    return this.modules.get(moduleName);
  }
}
```

### 2. Debouncing

```javascript
function debounce(fn, delay) {
  let timeoutId;
  return function (...args) {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => fn.apply(this, args), delay);
  };
}
```

### 3. Throttling

```javascript
function throttle(fn, limit) {
  let inThrottle;
  return function (...args) {
    if (!inThrottle) {
      fn.apply(this, args);
      inThrottle = true;
      setTimeout(() => (inThrottle = false), limit);
    }
  };
}
```

### 4. Memoization

```javascript
function memoize(fn, maxCache = 100) {
  const cache = new Map();

  return function (...args) {
    const key = JSON.stringify(args);

    if (cache.has(key)) {
      return cache.get(key);
    }

    const result = fn.apply(this, args);

    // LRU eviction
    if (cache.size >= maxCache) {
      const firstKey = cache.keys().next().value;
      cache.delete(firstKey);
    }

    cache.set(key, result);
    return result;
  };
}
```

## Platform-Specific Optimizations

### macOS

```javascript
// Use FSEvents for efficient file watching
import { watch } from 'fs';

const watcher = watch(directory, {
  recursive: true,
  persistent: false, // Don't keep process alive
});
```

### Linux

```javascript
// Use inotify for file watching
// Automatically handled by Node.js fs.watch()
```

### Windows

```javascript
// Use ReadDirectoryChangesW
// Automatically handled by Node.js fs.watch()
```

## Benchmarking

### Performance Test Suite

```javascript
import { performance } from 'perf_hooks';

function benchmark(name, fn, iterations = 1000) {
  const times = [];

  for (let i = 0; i < iterations; i++) {
    const start = performance.now();
    fn();
    times.push(performance.now() - start);
  }

  times.sort((a, b) => a - b);

  console.log(`${name}:`);
  console.log(`  Min: ${times[0].toFixed(3)}ms`);
  console.log(`  Max: ${times[times.length - 1].toFixed(3)}ms`);
  console.log(`  Avg: ${(times.reduce((a, b) => a + b) / times.length).toFixed(3)}ms`);
  console.log(`  P50: ${times[Math.floor(times.length * 0.5)].toFixed(3)}ms`);
  console.log(`  P95: ${times[Math.floor(times.length * 0.95)].toFixed(3)}ms`);
}
```

## Performance Checklist

### Before Release

- [ ] Startup time < 30ms
- [ ] Keystroke latency < 50ms
- [ ] Memory usage < 20MB idle
- [ ] No memory leaks over 1 hour
- [ ] 60 FPS maintained
- [ ] All operations < 100ms

### Monitoring in Production

- [ ] Track performance metrics
- [ ] Monitor memory usage
- [ ] Log slow operations
- [ ] Profile CPU usage
- [ ] Track error rates
- [ ] Monitor API latency
