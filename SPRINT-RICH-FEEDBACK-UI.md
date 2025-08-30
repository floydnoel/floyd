# Sprint: Rich Feedback UI for Model Actions

## Sprint Overview

**Goal**: Implement a rich, real-time feedback system for the model's streaming responses, showing what the AI is doing with clear visual indicators, similar to Claude Code but with enhancements.

**Scope**: Only the dynamic content area where model responses stream - NOT the fixed UI elements (prompt, header, status bar, etc.)

**Duration**: 1 sprint (2 weeks)
**Priority**: High
**Dependencies**: Core CLI implementation must be complete

## Current State

The current implementation shows:

- Plain text streaming character by character
- Simple "Thinking..." indicator
- Basic file write confirmations after completion
- No visual distinction for different action types

## Target State

A rich feedback system that shows:

- Action-specific visual indicators
- Progress tracking for multi-step operations
- Clear delineation between different types of content
- Real-time status updates as the model works

## Core Features

### 1. Action Type Indicators

**Description**: Visual badges/icons that appear when the model starts different actions

**Implementation**:

```javascript
const ActionTypes = {
  THINKING: { icon: '🤔', label: 'Thinking', color: 'blue' },
  READING: { icon: '📖', label: 'Reading file', color: 'cyan' },
  WRITING: { icon: '✏️', label: 'Writing code', color: 'green' },
  SEARCHING: { icon: '🔍', label: 'Searching', color: 'yellow' },
  ANALYZING: { icon: '🔬', label: 'Analyzing', color: 'magenta' },
  RUNNING: { icon: '▶️', label: 'Running command', color: 'orange' },
  TESTING: { icon: '🧪', label: 'Running tests', color: 'purple' },
  FIXING: { icon: '🔧', label: 'Fixing issues', color: 'red' },
};
```

**Display Format**:

```
[📖 Reading file: src/components/App.tsx]
├─ Found 245 lines
├─ Analyzing component structure...
└─ Complete ✓
```

### 2. Code Block Streaming with Syntax Hints

**Description**: Enhanced code block display during streaming

**Features**:

- Language detection from first line
- Indent guides that appear immediately
- Line numbers that update in real-time
- Soft syntax coloring (minimal, not full highlighting)

**Example Display**:

```
[✏️ Writing code: JavaScript]
┌─────────────────────────────
│  1 | function validateEmail(email) {
│  2 |   const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
│  3 |   return regex.test(email);
│  4 | }
└─────────────────────────────
```

### 3. Multi-Step Progress Tracking

**Description**: Visual progress for operations with multiple steps

**Display Format**:

```
[🔧 Fixing TypeScript errors]
├─ [1/5] ✓ Analyzing error in user.model.ts:45
├─ [2/5] ✓ Fixed: Missing type annotation
├─ [3/5] ⟳ Updating imports...
├─ [4/5] ⋯ Pending: Run type check
└─ [5/5] ⋯ Pending: Verify all errors resolved

Progress: ██████████░░░░░░░░░░ 40%
```

### 4. File Operation Preview

**Description**: Show what will be modified before confirmation

**Display Format**:

```
[✏️ File operation pending]
┌─ Target: src/utils/validator.js
├─ Action: Create new file
├─ Size: 1.2 KB (35 lines)
└─ Preview:
    │ export function validateEmail(email) {
    │   // Implementation here...
    │ }
    └─ ... 32 more lines

Confirm write? (y/n/preview): _
```

### 5. Command Execution Feedback

**Description**: Rich feedback for shell commands

**Display Format**:

```
[▶️ Running: npm test]
├─ Working directory: /Users/floyd/project
├─ Status: Running...
├─ Output:
│   PASS  src/utils/validator.test.js
│   PASS  src/components/App.test.js
│
│   Test Suites: 2 passed, 2 total
│   Tests:       8 passed, 8 total
└─ ✓ Completed successfully (2.3s)
```

### 6. Search Results Display

**Description**: Organized display of search results

**Display Format**:

```
[🔍 Searching for: "validateEmail"]
├─ Found 7 matches in 3 files
│
├─ src/utils/validator.js
│  ├─ Line 12: export function validateEmail(email) {
│  └─ Line 45: // validateEmail returns boolean
│
├─ src/components/Form.jsx
│  └─ Line 78: const isValid = validateEmail(formData.email);
│
└─ tests/validator.test.js
   ├─ Line 5: import { validateEmail } from '../src/utils/validator';
   ├─ Line 10: describe('validateEmail', () => {
   ├─ Line 12: const result = validateEmail('test@example.com');
   └─ Line 18: expect(validateEmail('invalid')).toBe(false);
```

### 7. Error Display with Context

**Description**: Clear error messages with helpful context

**Display Format**:

```
[⚠️ Error encountered]
├─ Type: TypeScript Compilation Error
├─ File: src/models/user.ts:45:10
├─ Message: Property 'email' does not exist on type 'User'
│
├─ Context:
│  43 | const user = new User();
│  44 | user.name = 'John';
│  45 | user.email = 'john@example.com';  // ← Error here
│       ^^^^^^
│  46 |
│
└─ Suggested fix: Add 'email: string' to User interface
```

## Technical Implementation

### 1. Stream Parser

````javascript
class StreamParser {
  constructor() {
    this.buffer = '';
    this.currentAction = null;
    this.codeBlockDepth = 0;
  }

  parseChunk(chunk) {
    // Detect action markers
    if (chunk.includes('<<ACTION:')) {
      return this.handleAction(chunk);
    }

    // Detect code blocks
    if (chunk.includes('```')) {
      return this.handleCodeBlock(chunk);
    }

    // Regular content
    return this.handleContent(chunk);
  }
}
````

### 2. Renderer System

```javascript
class RichRenderer {
  constructor(terminal) {
    this.terminal = terminal;
    this.activeBlocks = [];
    this.indentLevel = 0;
  }

  renderAction(action, status) {
    const { icon, label, color } = ActionTypes[action];
    const statusIcon = status === 'complete' ? '✓' : '⟳';

    this.terminal.write(this.formatBox(`${icon} ${label}`, color, statusIcon));
  }

  renderProgress(current, total, label) {
    const percentage = (current / total) * 100;
    const filled = Math.floor(percentage / 5);
    const bar = '█'.repeat(filled) + '░'.repeat(20 - filled);

    this.terminal.write(`\r${label}: ${bar} ${percentage.toFixed(0)}%`);
  }
}
```

### 3. State Management

```javascript
class FeedbackState {
  constructor() {
    this.currentOperation = null;
    this.steps = [];
    this.startTime = null;
    this.metrics = {
      filesRead: 0,
      filesWritten: 0,
      commandsRun: 0,
      searchesPerformed: 0,
    };
  }

  startOperation(type, description) {
    this.currentOperation = {
      type,
      description,
      startTime: Date.now(),
      steps: [],
    };
  }

  addStep(description, status = 'pending') {
    this.currentOperation.steps.push({
      description,
      status,
      timestamp: Date.now(),
    });
  }

  completeStep(index) {
    this.currentOperation.steps[index].status = 'complete';
    this.currentOperation.steps[index].duration =
      Date.now() - this.currentOperation.steps[index].timestamp;
  }
}
```

## Possible Improvements

### 1. Enhanced Features

- **Collapsible Sections**: Allow users to collapse/expand verbose output
- **Smart Truncation**: Intelligently truncate long outputs with "... X more lines"
- **Inline Diffs**: Show before/after changes inline for file modifications
- **Breadcrumb Trail**: Show the path of operations (File → Parse → Analyze → Fix)
- **Time Estimates**: ML-based estimates for operation completion time

### 2. Visual Enhancements

- **Animated Transitions**: Smooth transitions between action states
- **Color Gradients**: Gradient progress bars that change color based on completion
- **ASCII Art Diagrams**: Generate simple diagrams for architecture/flow explanations
- **Tree View Enhancements**: Better tree visualization for file structures
- **Sparklines**: Mini graphs for performance metrics

### 3. Interactive Elements

- **Pausable Operations**: Allow users to pause/resume long-running operations
- **Skip Steps**: Let users skip certain steps in multi-step operations
- **Preview Toggle**: Quick key to toggle between preview and full output
- **Quick Actions**: Keyboard shortcuts for common responses (y/n/preview/diff)
- **Output Filters**: Real-time filtering of output (errors only, warnings, etc.)

### 4. Performance Optimizations

- **Virtual Scrolling**: Only render visible portions of long outputs
- **Diff Algorithms**: Use efficient diff algorithms for showing changes
- **Lazy Loading**: Load file contents only when expanded
- **Output Buffering**: Smart buffering to reduce terminal flicker
- **Compression**: Compress old output that's scrolled off screen

### 5. Accessibility Features

- **Screen Reader Support**: Proper ARIA-like announcements for actions
- **High Contrast Mode**: Alternative color schemes for better visibility
- **Text-Only Mode**: Pure text output without icons/symbols
- **Configurable Verbosity**: User-adjustable detail levels
- **Sound Cues**: Optional audio feedback for completions/errors

### 6. Advanced Monitoring

- **Resource Usage**: Show CPU/memory usage during operations
- **Network Activity**: Indicate when making API calls
- **Token Usage**: Real-time token counting with cost estimates
- **Operation History**: Recent operations log with replay capability
- **Performance Metrics**: Show operation timing and efficiency

### 7. Error Recovery

- **Retry Mechanisms**: Automatic retry with exponential backoff
- **Partial Recovery**: Continue operation from last successful step
- **Rollback Preview**: Show what will be rolled back before undo
- **Error Suggestions**: AI-powered suggestions for fixing errors
- **Checkpoint System**: Save state at key points for recovery

## Implementation Plan

### Week 1: Core Infrastructure

- Day 1-2: Stream parser and state management
- Day 3-4: Basic action indicators and progress tracking
- Day 5: Code block streaming with formatting

### Week 2: Rich Features & Polish

- Day 6-7: Multi-step progress and file operation preview
- Day 8-9: Search results and error display
- Day 10: Testing, bug fixes, and polish

## Success Metrics

- Stream parsing latency < 10ms per chunk
- Zero loss of streamed content
- Smooth animations at 60 FPS
- Memory usage increase < 5MB for typical session
- User satisfaction score > 4.5/5

## Testing Strategy

- Unit tests for stream parser
- Integration tests for renderer system
- Performance benchmarks for large outputs
- User acceptance testing with beta users
- Stress testing with rapid action changes

## Dependencies

- Terminal library must support ANSI colors
- Readline must not conflict with render updates
- Node.js streams API for efficient processing

## Risks & Mitigations

- **Risk**: Terminal compatibility issues
  - **Mitigation**: Fallback to simple output mode
- **Risk**: Performance degradation with long sessions
  - **Mitigation**: Implement output pruning and compression
- **Risk**: Confusing UI with too much information
  - **Mitigation**: User-configurable verbosity levels

## Notes

- All visual elements should be optional/configurable
- Must maintain backward compatibility with simple terminal mode
- Consider implementing as a plugin system for extensibility
- Should work with both light and dark terminal themes
