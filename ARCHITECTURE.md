# fffloyd CLI - System Architecture

## Overview

fffloyd follows a modular, event-driven architecture built on pure Node.js with minimal external dependencies. The system prioritizes performance, maintainability, and user experience.

## System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                         User Terminal                        │
└─────────────────┬───────────────────────────┬───────────────┘
                  │                           │
                  ▼                           ▼
┌─────────────────────────────┐ ┌─────────────────────────────┐
│     Readline Interface       │ │      Terminal Renderer       │
│   - Native keybindings       │ │   - 60 FPS updates          │
│   - History management       │ │   - ANSI escape codes       │
│   - Tab completion          │ │   - Smart diffing           │
└──────────────┬──────────────┘ └──────────────┬──────────────┘
               │                                │
               ▼                                ▼
┌──────────────────────────────────────────────────────────────┐
│                      Command Processor                       │
│   - Natural language parsing                                 │
│   - Slash command routing                                    │
│   - Context awareness                                        │
└─────────────┬────────────────────────────────┬──────────────┘
              │                                │
              ▼                                ▼
┌──────────────────────────┐    ┌──────────────────────────────┐
│    Context Manager       │    │      AI Integration          │
│  - Token tracking        │◄───┤  - Provider abstraction      │
│  - Compression engine    │    │  - Streaming responses       │
│  - Cost calculation      │    │  - Rate limiting             │
└──────────────────────────┘    └──────────────────────────────┘
              │                                │
              ▼                                ▼
┌──────────────────────────────────────────────────────────────┐
│                      File System Layer                       │
│   - Atomic operations                                        │
│   - Undo/redo log                                           │
│   - Stream processing                                        │
│   - Backup management                                        │
└──────────────────────────────────────────────────────────────┘
```

## Core Components

### 1. CLI Interface Layer

#### Readline Manager (`lib/cli.js`)

```javascript
class CLIInterface {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
      prompt: '> ',
    });
  }
}
```

- Preserves native terminal keybindings
- Manages command history
- Handles tab completion
- Processes user input

#### Terminal Renderer (`lib/terminal.js`)

```javascript
class TerminalRenderer {
  constructor() {
    this.buffer = [];
    this.frameTime = 16; // 60 FPS
  }
}
```

- Batched rendering at 60 FPS
- ANSI escape sequence management
- Smart diffing to minimize redraws
- Progress indicators and animations

### 2. Command Processing Layer

#### Command Router (`lib/commands.js`)

```javascript
class CommandProcessor {
  async process(input) {
    if (input.startsWith('/')) {
      return this.handleSlashCommand(input);
    }
    return this.handleNaturalLanguage(input);
  }
}
```

- Routes slash commands to handlers
- Processes natural language requests
- Maintains command history
- Validates command syntax

#### Natural Language Handler

- Interprets user intent
- Extracts parameters and context
- Maps to appropriate actions
- Generates code based on descriptions

### 3. Context Management Layer

#### Context Manager (`lib/context.js`)

```javascript
class ContextManager {
  constructor() {
    this.tokens = 0;
    this.messages = [];
    this.files = new Map();
  }
}
```

- Tracks token usage
- Implements compression algorithms
- Manages conversation history
- Calculates costs

#### Compression Engine

- Intelligent summarization
- Selective history preservation
- Context prioritization
- Automatic cleanup

### 4. AI Integration Layer

#### AI Provider (`lib/ai.js`)

```javascript
class AIProvider {
  async complete(prompt) {
    // Direct OpenRouter API call with native fetch
    const response = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      headers: { Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({ model: this.model, messages: prompt }),
    });
    return this.processStream(response.body);
  }
}
```

- OpenRouter unified API (100+ models)
- Native fetch (no SDK needed)
- Stream processing
- Error handling and retries
- Rate limiting
- Response caching
- Dynamic model switching

### 5. File System Layer

#### File Manager (`lib/files.js`)

```javascript
class FileManager {
  async read(path) {
    return fs.readFile(path, 'utf8');
  }

  async write(path, content) {
    // Atomic write with backup
    const temp = `${path}.tmp`;
    await fs.writeFile(temp, content);
    await fs.rename(temp, path);
  }
}
```

- Atomic file operations
- Automatic backups
- Stream processing for large files
- Path validation and sanitization

#### Undo/Redo System

```javascript
class UndoManager {
  constructor() {
    this.history = [];
    this.pointer = -1;
  }
}
```

- Transaction log
- Rollback capability
- State snapshots
- Memory-efficient storage

## Data Flow

### 1. Input Processing Flow

```
User Input → Readline → Command Parser → Router → Handler → Response
```

### 2. AI Processing Flow

```
Natural Language → Context Builder → AI Provider → Response Parser → Code Generator → File Writer
```

### 3. File Operation Flow

```
Operation Request → Validation → Backup → Execute → Log → Confirm
```

## Event System

### Core Events

```javascript
// Event-driven architecture
class EventBus extends EventEmitter {
  // Core events
  'input:received';
  'command:executed';
  'file:modified';
  'context:updated';
  'ai:response';
  'error:occurred';
}
```

## State Management

### Application State

```javascript
const state = {
  session: {
    id: uuid(),
    startTime: Date.now(),
    tokens: 0,
    cost: 0,
  },
  context: {
    messages: [],
    files: new Map(),
    symbols: new Map(),
  },
  config: {
    model: 'claude-3',
    theme: 'dark',
  },
};
```

## Performance Optimizations

### 1. Input Buffering

- Batch keystrokes every 16ms
- Debounce rapid inputs
- Queue commands efficiently

### 2. Render Optimization

- Virtual terminal buffer
- Diff-based updates
- Frame rate limiting
- Progressive rendering

### 3. Memory Management

- Object pooling for frequent allocations
- Streaming for large files
- Garbage collection optimization
- LRU cache for AI responses

### 4. Async Patterns

```javascript
// Non-blocking operations
async function processLargeFile(path) {
  const stream = fs.createReadStream(path);
  for await (const chunk of stream) {
    await process(chunk);
    // Yield to event loop
    await new Promise((resolve) => setImmediate(resolve));
  }
}
```

## Error Handling

### Error Recovery Strategy

1. **Graceful Degradation** - Continue operation with reduced functionality
2. **Automatic Retry** - Exponential backoff for transient failures
3. **User Notification** - Clear, actionable error messages
4. **State Preservation** - Never lose user work
5. **Rollback Capability** - Undo failed operations

### Error Types

```javascript
class CLIError extends Error {
  constructor(message, code, recoverable = true) {
    super(message);
    this.code = code;
    this.recoverable = recoverable;
  }
}
```

## Security Considerations

### API Key Management

- Store in user home directory
- Encrypt at rest
- Never log or display
- Validate before use

### File System Security

- Path traversal prevention
- Permission checking
- Sandbox enforcement
- Input sanitization

## Scalability Considerations

### Handling Large Codebases

- Incremental file indexing
- Lazy symbol loading
- Efficient caching strategies
- Stream processing

### Context Window Management

- Smart truncation algorithms
- Priority-based retention
- Automatic summarization
- Checkpoint/restore

## Testing Architecture

### Test Layers

1. **Unit Tests** - Individual component testing
2. **Integration Tests** - Component interaction testing
3. **E2E Tests** - Full workflow testing
4. **Performance Tests** - Benchmark critical paths

### Test Infrastructure

```javascript
// Using built-in Node.js test runner
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
```

## Deployment Architecture

### Package Structure

```
fffloyd/
├── bin/
│   └── floyd          # Executable entry point
├── lib/               # Core modules
├── test/              # Test files
└── package.json       # Minimal dependencies
```

### Distribution

- npm package
- Standalone executables (optional)
- Docker image (optional)

## Future Extensibility

### Plugin Architecture (Future)

```javascript
class PluginManager {
  async load(pluginPath) {
    // Dynamic plugin loading
  }
}
```

### Potential Extensions

- Custom command handlers
- Additional AI providers
- Language-specific parsers
- Tool integrations

## Key Design Decisions

1. **Pure Node.js** - Minimize dependencies for performance and security
2. **Stream-first** - Handle large files efficiently
3. **Event-driven** - Loose coupling between components
4. **Fail-safe** - Never lose user work
5. **Performance-focused** - 60 FPS, sub-50ms response
