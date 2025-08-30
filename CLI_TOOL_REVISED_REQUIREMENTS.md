# CLI Coding Tool - Revised Requirements (Zero-Dependency Approach)

## Updated Technical Stack

### Core Technologies (Revised)

- **Language**: Pure JavaScript (ES2024+) - NO TypeScript for development
- **Runtime**: Node.js 22+ minimum (v24 is current LTS) with maximum use of built-ins
- **CLI Framework**: NONE - use readline built-in
- **Build Tool**: NONE - use native ES modules
- **Testing**: Node.js built-in test runner (stable in v22+)

### Minimal Dependencies (If Absolutely Necessary)

- **Colors**: picocolors (0 dependencies) or ANSI codes directly
- **Arg Parsing**: mri (0 dependencies) or manual parsing
- **AI SDK**: Unfortunately required - minimize to single provider

### Dependency Evaluation Criteria

Each dependency must pass ALL criteria:

1. Zero or minimal sub-dependencies
2. < 100KB unpacked size
3. > 10,000 weekly downloads
4. Commits in last 3 months
5. No viable built-in alternative

## Revised Architecture

### Core Modules (Zero External Dependencies)

```javascript
// index.js - Entry point
import { startCLI } from './lib/cli.js';

// lib/cli.js - Main loop using readline
import { createInterface } from 'readline';
import { processCommand } from './processor.js';

// lib/fs.js - File operations using fs/promises
import { readFile, writeFile, access } from 'fs/promises';
import { createReadStream, createWriteStream } from 'fs';

// lib/git.js - Git operations using child_process
import { exec } from 'child_process';
import { promisify } from 'util';

// lib/ai.js - AI integration (only external dependency)
// Minimal wrapper around AI provider SDK

// lib/parser.js - Code parsing using RegExp and manual AST
// No babel, no tree-sitter

// lib/utils.js - Utility functions
// Manual implementations, no lodash
```

## Revised Sprint Plan (Zero-Dependency Focus)

### Sprint 1: Pure Node.js Foundation (Weeks 1-2)

**Zero External Dependencies**

- Implement readline-based CLI loop
- Manual argument parsing
- Built-in fs/promises for config
- Native ES modules setup
- Node:test for testing

**Implementation**:

```javascript
// Pure Node.js CLI
import { createInterface } from 'readline';
const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: '> ',
});

rl.on('line', async (input) => {
  await processCommand(input);
  rl.prompt();
});
```

### Sprint 2: File Operations (Weeks 3-4)

**Zero External Dependencies**

- fs/promises for all file operations
- Stream API for large files
- Manual atomic writes
- Custom backup system
- Path manipulation with built-in path module

### Sprint 3: Minimal AI Integration (Weeks 5-6)

**Single Required Dependency**

- Minimal wrapper around AI SDK
- Manual retry logic
- Stream parsing without libraries
- Token counting implementation
- Response caching with Map

### Sprint 4: Manual Code Parsing (Weeks 7-8)

**Zero External Dependencies**

- RegExp-based language detection
- Manual tokenization
- Simple AST construction
- Symbol extraction with RegExp
- Manual import/dependency parsing

### Sprint 5: Git with child_process (Weeks 9-10)

**Zero External Dependencies**

- child_process.exec for git commands
- Manual output parsing
- Stream-based diff handling
- Status parsing with RegExp
- No simple-git or similar

### Sprint 6: Built-in Testing (Weeks 11-12)

**Zero External Dependencies**

- Node:test for all testing (stable in v22+)
- Assert module with strict mode
- Built-in mock functionality
- Built-in test coverage reporting
- Snapshot testing with built-in features
- No Jest, no external runners

## Performance Optimizations (No Libraries)

### Memory Management

```javascript
// Use streams for large files
import { pipeline } from 'stream/promises';
import { createReadStream, createWriteStream } from 'fs';

async function copyLargeFile(opts) {
  const { source, destination } = opts;
  await pipeline(createReadStream(source), createWriteStream(destination));
}
```

### Caching Strategy

```javascript
// Simple in-memory cache
class Cache {
  constructor(opts = {}) {
    this.store = new Map();
    this.maxSize = opts.maxSize || 100;
  }

  get(key) {
    const item = this.store.get(key);
    if (item && item.expires > Date.now()) {
      return item.value;
    }
    this.store.delete(key);
    return null;
  }

  set(key, value, ttl = 300000) {
    if (this.store.size >= this.maxSize) {
      const firstKey = this.store.keys().next().value;
      this.store.delete(firstKey);
    }
    this.store.set(key, {
      value,
      expires: Date.now() + ttl,
    });
  }
}
```

### Async Operations

```javascript
// Parallel processing without libraries
async function processFiles(opts) {
  const { files, operation } = opts;
  const results = await Promise.allSettled(files.map((file) => operation({ file })));
  return results;
}
```

## Revised Success Metrics

### Performance (No Dependency Overhead)

- **Startup time**: < 30ms cold start, < 10ms warm start
- **Memory usage**: < 20MB idle, < 50MB active
- **CPU usage**: < 1% idle, < 10% active typing, < 25% file operations
- **Response time**: < 50ms keystroke latency (60+ FPS)
- **Install size**: < 5MB total
- **Dependency count**: ≤ 3 total
- **Zero memory leaks** over extended sessions
- **No perceptible lag** during interaction

### Code Quality

- 100% built-in Node.js APIs where possible
- Zero security vulnerabilities from dependencies
- No dependency update maintenance burden
- Predictable behavior without library magic

## Implementation Examples

### Color Output (No Chalk)

```javascript
// ANSI color codes directly
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
};

function colorize(text, color) {
  return `${colors[color]}${text}${colors.reset}`;
}

// OR if complex, use picocolors (0 deps)
```

### Progress Indicator (No Ora)

```javascript
// Simple spinner without libraries
class Spinner {
  constructor(opts = {}) {
    this.frames = opts.frames || ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];
    this.interval = opts.interval || 80;
    this.current = 0;
    this.timer = null;
  }

  start(text = '') {
    this.timer = setInterval(() => {
      process.stdout.write(`\r${this.frames[this.current]} ${text}`);
      this.current = (this.current + 1) % this.frames.length;
    }, this.interval);
  }

  stop() {
    clearInterval(this.timer);
    process.stdout.write('\r\x1b[K');
  }
}
```

### Configuration (No dotenv)

```javascript
// Simple config without libraries
import { readFile } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';

async function loadConfig() {
  const configPath = join(homedir(), '.cliconfig.json');
  try {
    const data = await readFile(configPath, 'utf8');
    return JSON.parse(data);
  } catch {
    return {};
  }
}
```

## Revised Epics

### Epic 1: Zero-Dependency Core

- Pure Node.js implementation
- No external CLI frameworks
- Built-in modules only
- Manual implementations of common patterns

### Epic 2: Minimal AI Layer

- Single SDK dependency
- Thin wrapper pattern
- No middleware or abstractions
- Direct API communication

### Epic 3: Performance Without Libraries

- Stream-based processing
- Manual optimization
- Built-in profiling tools
- No performance monitoring libraries

## Development Constraints

### MUST Use

- Node.js built-in modules
- Native ES modules
- Async/await patterns
- Stream API for large data
- Worker threads for CPU tasks

### MUST NOT Use

- CLI frameworks
- File system helpers
- HTTP client libraries
- Testing frameworks (except built-in)
- Utility libraries
- Date libraries
- Logging frameworks
- Config loaders
- Validation libraries

## Final Package.json Structure

```json
{
  "name": "cli-coding-tool",
  "version": "1.0.0",
  "type": "module",
  "engines": {
    "node": ">=22.0.0"
  },
  "dependencies": {
    "picocolors": "^1.0.0",
    "@anthropic-ai/sdk": "^latest"
  },
  "devDependencies": {
    "prettier": "^3.0.0",
    "eslint": "^8.0.0"
  },
  "scripts": {
    "start": "node index.js",
    "test": "node --test",
    "format": "prettier --write .",
    "lint": "eslint ."
  }
}
```
