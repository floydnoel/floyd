# Node.js CLI Development Rules

## Core Philosophy

Minimize dependencies at all costs. When a dependency is absolutely necessary, choose the most performant option with the least sub-dependencies that is actively maintained.

## Development Rules

### Tech Stack

- **Language**: Pure JavaScript (ES2024+). NO TypeScript for active development.
- **Runtime**: Node.js 22+ minimum (v24 is current LTS, use latest built-in modules maximally)
- **Build**: NO build step if possible. Use native ES modules.

### Dependencies Policy

- **STRICTLY AVOID** external dependencies when Node.js built-ins suffice
- **EVALUATE** every dependency against:
  - Zero/minimal sub-dependencies (check with `npm view <package> dependencies`)
  - Active maintenance (commits in last 3 months)
  - Performance benchmarks
  - Bundle size
  - Weekly downloads > 10,000
- **APPROVED** minimal dependencies (if absolutely needed):
  - `chalk` or `picocolors` for colors (picocolors preferred - zero deps)
  - `minimist` or `mri` for argument parsing (mri preferred - zero deps)
  - NO heavyweight CLI frameworks (Commander.js, Yargs, etc.)

### Core Implementation Rules

#### File System Operations

- Use Node.js built-in `fs/promises` exclusively
- Use `fs.createReadStream/createWriteStream` for large files
- Implement atomic writes manually with temp files + rename
- NO fs-extra, NO graceful-fs, NO rimraf

#### CLI Interface

- Use `readline` built-in for interactive prompts
- PRESERVE all native terminal keybindings (Ctrl-A, Ctrl-E, Ctrl-K, etc.)
- Let readline handle ALL line editing (don't use raw mode)
- Use `process.stdin/stdout` with `terminal: true`
- Parse args with minimal helper or manual parsing
- NO inquirer, NO prompts, NO blessed, NO ink
- NO custom keybinding overrides

#### Process Management

- Use `child_process` built-in for git and external commands
- Use `worker_threads` for CPU-intensive operations
- NO execa, NO cross-spawn

#### HTTP/Network

- Use built-in `fetch` (stable in Node 22+)
- NO axios, NO got, NO node-fetch

#### Testing

- Use Node.js built-in test runner (`node:test`) - stable and feature-complete in v22+
- Use built-in `assert` module with `strict` mode
- Use built-in mock functionality (`mock` from `node:test`)
- Use built-in coverage with `--experimental-test-coverage`
- NO Jest, NO Mocha, NO testing libraries

#### Parsing/Validation

- Use built-in `JSON.parse/stringify`
- Write custom validators
- Use RegExp for pattern matching
- NO joi, NO yup, NO ajv (unless absolutely critical)

### Code Practices

#### Function Design

- Pass parameters as single `opts` object:

```javascript
function processFile(opts) {
  const { path, encoding = 'utf8', backup = true } = opts;
  // ...
}
```

#### Documentation

- Write JSDoc for ALL functions:

```javascript
/**
 * Reads and parses a source file
 * @param {Object} opts - Options object
 * @param {string} opts.path - File path to read
 * @param {string} [opts.encoding='utf8'] - File encoding
 * @returns {Promise<string>} Parsed file content
 */
async function readSourceFile(opts) {
  // ...
}
```

#### Error Handling

- Use custom error classes:

```javascript
class CLIError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'CLIError';
    this.code = code;
  }
}
```

- NO error handling libraries

#### State Management

- Use simple object state with getter/setter functions
- Use EventEmitter for reactive updates if needed
- NO state management libraries

#### Async Patterns

- Use async/await exclusively
- Use Promise.all/Promise.allSettled for concurrency
- NO observables, NO RxJS patterns

#### Performance

- Profile with built-in `perf_hooks` and `--inspect`
- Use streams for large data
- Minimize object creation in hot paths
- Cache file reads when appropriate

### Structure Guidelines

#### Project Organization

```
/
├── index.js          # Entry point
├── lib/
│   ├── cli.js        # CLI loop implementation
│   ├── fs.js         # File system operations
│   ├── git.js        # Git operations
│   ├── ai.js         # AI integration
│   └── utils.js      # Utility functions
├── test/
│   └── *.test.js     # Test files
└── package.json      # Minimal dependencies
```

#### Module Pattern

- Use ES modules (`import`/`export`)
- One primary export per file
- Group related utilities together

### Specific Implementations

#### Reading User Input

```javascript
import { createInterface } from 'readline';

const rl = createInterface({
  input: process.stdin,
  output: process.stdout,
});

// Use rl.question() or async iterator
```

#### File Operations

```javascript
import { readFile, writeFile, rename } from 'fs/promises';
import { createReadStream, createWriteStream } from 'fs';
import { pipeline } from 'stream/promises';
```

#### Git Operations

```javascript
import { exec } from 'child_process';
import { promisify } from 'util';
const execAsync = promisify(exec);

async function gitStatus() {
  const { stdout } = await execAsync('git status --porcelain');
  return stdout;
}
```

#### Colors (if needed)

```javascript
// Prefer ANSI codes directly
const red = (str) => `\x1b[31m${str}\x1b[0m`;
const green = (str) => `\x1b[32m${str}\x1b[0m`;

// OR use picocolors (zero deps) if complex
import pc from 'picocolors';
```

### STRICTLY AVOID

- CLI frameworks (Commander, Yargs, Oclif)
- File system helpers (fs-extra, rimraf, mkdirp)
- Process helpers (execa, cross-spawn)
- HTTP clients (axios, got, request)
- Testing frameworks (Jest, Mocha, Chai)
- Logging libraries (winston, bunyan, pino)
- Config loaders (dotenv, config, convict)
- Validation libraries (joi, yup, ajv)
- Date libraries (moment, date-fns)
- Utility libraries (lodash, underscore, ramda)
- ORM/Database libraries (unless specifically needed)
- Observable/Reactive patterns
- Dependency injection frameworks
- Decorators or experimental features

### Performance Targets

- **Startup time**: < 30ms cold, < 10ms warm
- **Memory**: < 20MB idle, < 50MB active
- **CPU**: < 1% idle, < 10% typing, < 25% file ops
- **Latency**: < 50ms keystroke response (60+ FPS)
- **Frame rate**: 60+ FPS for all animations/updates
- **Zero dependencies** is the goal
- **No memory leaks** - stable over 24+ hour sessions
- **Instant feedback** - no perceptible lag

### Formatting & Linting

- Format with Prettier (dev dependency only)
- Lint with ESLint (dev dependency only)
- NO runtime formatting/linting

### Notes

- Don't add useless comments
- Write concise, clear code
- Avoid premature optimization
- Profile before optimizing
- Use built-in Node.js modules first
- Every dependency must be justified
- Prefer copying small utilities over adding dependencies
