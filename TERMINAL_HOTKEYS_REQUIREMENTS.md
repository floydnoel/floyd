# Terminal Hotkey Support Requirements

## Core Principle

The CLI must respect and preserve ALL native terminal keybindings. Users should feel like they're using their normal terminal, not fighting against a custom input system.

## Required macOS Terminal Hotkeys (Emacs-style)

### Cursor Movement

- **Ctrl-A** (`^A`) - Move to beginning of line
- **Ctrl-E** (`^E`) - Move to end of line
- **Ctrl-F** (`^F`) - Move forward one character (→)
- **Ctrl-B** (`^B`) - Move backward one character (←)
- **Alt-F** (`⌥→`) - Move forward one word
- **Alt-B** (`⌥←`) - Move backward one word
- **Ctrl-P** (`^P`) - Previous command in history (↑)
- **Ctrl-N** (`^N`) - Next command in history (↓)

### Text Editing

- **Ctrl-D** (`^D`) - Delete character under cursor (or exit if line empty)
- **Ctrl-H** (`^H`) - Delete character before cursor (backspace)
- **Ctrl-W** (`^W`) - Delete word before cursor
- **Ctrl-K** (`^K`) - Kill (cut) from cursor to end of line
- **Ctrl-U** (`^U`) - Kill (cut) from cursor to beginning of line
- **Ctrl-Y** (`^Y`) - Yank (paste) previously killed text
- **Alt-D** (`⌥D`) - Delete word after cursor
- **Alt-Backspace** - Delete word before cursor
- **Ctrl-T** (`^T`) - Transpose characters

### Line Control

- **Ctrl-C** (`^C`) - Cancel current command/operation
- **Ctrl-D** (`^D`) - Exit (when line is empty)
- **Ctrl-L** (`^L`) - Clear screen
- **Ctrl-J** (`^J`) - Same as Enter
- **Ctrl-M** (`^M`) - Same as Enter
- **Ctrl-O** (`^O`) - Execute command and bring up next from history

### Search

- **Ctrl-R** (`^R`) - Reverse search history
- **Ctrl-S** (`^S`) - Forward search history (if not suspended by terminal)
- **Ctrl-G** (`^G`) - Cancel search

### Process Control

- **Ctrl-Z** (`^Z`) - Suspend process
- \*\*Ctrl-\*\* (`^\`) - Quit with core dump
- **Ctrl-Q** (`^Q`) - Resume output (XON)
- **Ctrl-S** (`^S`) - Pause output (XOFF)

## Implementation Strategy

### Use readline in raw mode correctly

```javascript
import readline from 'readline';

// WRONG - This breaks terminal hotkeys
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: false, // DON'T DO THIS
});

// RIGHT - Preserve terminal functionality
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  terminal: true, // Keep terminal mode
  prompt: '> ',
  completer: autocompleteFunction,
  history: loadHistory(),
  historySize: 1000,
  removeHistoryDuplicates: true,
});

// Let readline handle ALL the keybindings
rl.on('line', (input) => {
  // Process complete lines only
  processCommand(input);
  rl.prompt();
});

// Handle Ctrl-C gracefully
rl.on('SIGINT', () => {
  console.log('\nUse Ctrl-D to exit');
  rl.prompt();
});

// Handle Ctrl-D (EOF)
rl.on('close', () => {
  console.log('\nGoodbye!');
  process.exit(0);
});
```

### DO NOT intercept raw keystrokes

```javascript
// WRONG - This breaks terminal hotkeys
process.stdin.on('keypress', (ch, key) => {
  if (key.ctrl && key.name === 'a') {
    // Don't override Ctrl-A!
  }
});

// RIGHT - Let readline handle it
// Don't use raw mode unless absolutely necessary
// If you must use raw mode, pass through unhandled keys
```

### Preserve kill ring (cut/paste buffer)

```javascript
// The terminal maintains its own kill ring for Ctrl-K/Ctrl-U/Ctrl-Y
// DO NOT interfere with this mechanism
// Let readline handle it natively
```

### History Management

```javascript
// Use readline's built-in history
import { readFile, writeFile } from 'fs/promises';
import { join } from 'path';
import { homedir } from 'os';

const HISTORY_FILE = join(homedir(), '.cli_tool_history');
const MAX_HISTORY = 10000;

async function loadHistory() {
  try {
    const data = await readFile(HISTORY_FILE, 'utf8');
    return data.split('\n').filter(Boolean);
  } catch {
    return [];
  }
}

async function saveHistory(rl) {
  const history = rl.history.slice(0, MAX_HISTORY);
  await writeFile(HISTORY_FILE, history.join('\n'));
}

// Load history on start
rl.history.push(...(await loadHistory()));

// Save history on exit
process.on('exit', () => saveHistory(rl));
```

## Platform-Specific Considerations

### macOS Terminal.app / iTerm2

- Full Emacs keybinding support
- Option key as Meta key (Alt)
- Mission Control hotkeys may conflict (user configurable)

### Linux (GNOME Terminal, Konsole, etc.)

- Similar Emacs bindings
- Alt key typically works as Meta
- Some distros may have different defaults

### Windows (Windows Terminal, WSL)

- WSL provides full Linux-style support
- Windows Terminal supports most bindings
- PowerShell/CMD have different conventions

## Testing Requirements

### Hotkey Test Suite

```javascript
import { test } from 'node:test';
import { spawn } from 'child_process';

test('Ctrl-A moves to beginning of line', async () => {
  const proc = spawn('node', ['index.js']);

  // Send text
  proc.stdin.write('hello world');

  // Send Ctrl-A
  proc.stdin.write('\x01');

  // Cursor should be at position 0
  // Additional assertions...
});

test('Ctrl-K kills to end of line', async () => {
  // Test kill ring functionality
});

test('Ctrl-R searches history', async () => {
  // Test reverse search
});
```

### Manual Testing Checklist

- [ ] Ctrl-A moves to line start
- [ ] Ctrl-E moves to line end
- [ ] Ctrl-K kills to end of line
- [ ] Ctrl-U kills to beginning of line
- [ ] Ctrl-Y yanks killed text
- [ ] Ctrl-W deletes word
- [ ] Ctrl-D deletes char or exits
- [ ] Ctrl-C cancels current operation
- [ ] Ctrl-L clears screen
- [ ] Ctrl-R searches history
- [ ] Ctrl-P/N navigate history
- [ ] Alt-F/B move by word
- [ ] Tab completion works

## Common Pitfalls to Avoid

### DON'T

- ❌ Use `process.stdin.setRawMode(true)` without careful handling
- ❌ Override terminal keybindings with custom handlers
- ❌ Implement your own line editor
- ❌ Break muscle memory from bash/zsh
- ❌ Ignore terminal capabilities (`$TERM`)
- ❌ Hardcode escape sequences

### DO

- ✅ Use readline's built-in functionality
- ✅ Preserve all native keybindings
- ✅ Test in multiple terminals
- ✅ Support both Emacs and Vi modes (if user configured)
- ✅ Respect user's `.inputrc` configuration
- ✅ Handle edge cases (empty input, long lines)

## Configuration Support

### Read .inputrc

```javascript
// Respect user's readline configuration
import { readFile } from 'fs/promises';
import { homedir } from 'os';

async function loadInputRC() {
  try {
    const inputrc = await readFile(join(homedir(), '.inputrc'), 'utf8');
    // Parse and apply relevant settings
    // set editing-mode vi
    // set show-all-if-ambiguous on
    // etc.
  } catch {
    // Use defaults
  }
}
```

### Environment Variables

```javascript
// Respect terminal environment
const termType = process.env.TERM || 'xterm-256color';
const hasColors = process.stdout.hasColors();
const columns = process.stdout.columns;
const rows = process.stdout.rows;

// Adjust behavior based on terminal capabilities
```

## Success Criteria

### Must Have

- ✅ ALL standard Emacs keybindings work
- ✅ Ctrl-C doesn't crash the app
- ✅ Ctrl-D exits cleanly
- ✅ History navigation with arrows/Ctrl-P/N
- ✅ Kill ring (Ctrl-K/U/Y) works correctly
- ✅ Word navigation (Alt-F/B) works
- ✅ Tab completion functions

### Should Have

- ✅ Vi mode support (if configured)
- ✅ Multiline editing support
- ✅ Bracket matching
- ✅ Syntax highlighting during input

### Nice to Have

- ✅ Custom keybinding configuration
- ✅ Tmux/screen integration
- ✅ Mouse support (if terminal supports)

## Implementation Example

```javascript
// Correct implementation that preserves all hotkeys
import readline from 'readline';
import { once } from 'events';

class CLIInterface {
  constructor() {
    this.rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      terminal: true,
      prompt: '> ',
      historySize: 10000,
      removeHistoryDuplicates: true,
      completer: this.completer.bind(this),
    });

    this.setupHandlers();
  }

  setupHandlers() {
    // Only handle complete lines, not individual keystrokes
    this.rl.on('line', (input) => {
      this.processInput(input);
      this.rl.prompt();
    });

    // Graceful Ctrl-C handling
    this.rl.on('SIGINT', () => {
      if (this.rl.line.length > 0) {
        // Clear current line
        this.rl.line = '';
        this.rl.cursor = 0;
        this.rl.prompt();
      } else {
        // Exit on empty line
        this.rl.question('Exit? (y/n) ', (answer) => {
          if (answer.match(/^y(es)?$/i)) {
            this.rl.close();
          } else {
            this.rl.prompt();
          }
        });
      }
    });

    // Clean exit on Ctrl-D
    this.rl.on('close', () => {
      console.log('\nGoodbye!');
      process.exit(0);
    });
  }

  completer(line) {
    // Tab completion logic
    const completions = ['help', 'exit', 'clear'];
    const hits = completions.filter((c) => c.startsWith(line));
    return [hits.length ? hits : completions, line];
  }

  processInput(input) {
    // Handle the complete line of input
    // All editing was already handled by readline
    console.log(`Processing: ${input}`);
  }

  start() {
    console.log('CLI Ready (all hotkeys preserved)');
    this.rl.prompt();
  }
}

// Usage
const cli = new CLIInterface();
cli.start();
```
