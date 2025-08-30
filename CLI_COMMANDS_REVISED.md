# CLI Agent Commands - Revised Specification

## Core Philosophy

- **Natural language is primary** - users describe what they want to build
- **Slash commands are for CLI management** - not for git/code operations
- **User maintains control** - over git commits, testing, deployment

## Primary Interface: Natural Language

Users just type what they want the agent to do:

```
> "add a dark mode toggle to the settings page"
> "refactor this function to use async/await"
> "write tests for the auth module"
> "explain how the router works"
> "fix the TypeScript errors"
> "make this component responsive"
```

## Slash Commands (CLI Management Only)

### Context & Memory Management

#### `/clear` (alias: `/reset`)

Clear conversation history and free up context

```
/clear              # Clear all history, start fresh
/clear --keep-files # Clear chat but remember open files
```

#### `/compact [instructions]`

Clear conversation history but keep a summary in context

```
/compact            # Auto-summarize important points
/compact "focus on the auth implementation"  # Guided summary
/compact --aggressive  # Maximum compression
```

#### `/context`

Visualize current context usage as a colored grid

```
/context            # Show visual context usage
/context --details  # Show what's using context
/context --free     # Show available context
```

### Session Management

#### `/cost`

Show the total cost and duration of the current session

```
/cost               # Current session cost
/cost --detailed    # Breakdown by model/tokens
/cost --history     # Historical costs
```

#### `/undo [n]`

Undo last file operations (not git operations)

```
/undo               # Undo last file change
/undo 3             # Undo last 3 file changes
/undo --preview     # Show what would be undone
```

#### `/redo [n]`

Redo file operations

```
/redo               # Redo last undone change
/redo 2             # Redo 2 changes
```

### Working Directory Management

#### `/add-dir [path]`

Add a new working directory to monitor/access

```
/add-dir src/       # Add src to working set
/add-dir ../lib     # Add external library
/add-dir --recursive src/  # Add with all subdirs
```

#### `/remove-dir [path]`

Remove directory from working set

```
/remove-dir src/tests  # Stop monitoring tests
/remove-dir --all      # Clear all directories
```

#### `/dirs`

List current working directories

```
/dirs               # Show all monitored directories
/dirs --tree        # Show as tree structure
```

### Process Management

#### `/bashes`

List and manage background bash shells

```
/bashes             # List all background shells
/bashes --kill 1    # Kill shell with ID 1
/bashes --output 2  # Show output from shell 2
/bashes --clear     # Kill all shells
```

#### `/ps`

Show running background processes

```
/ps                 # List all processes
/ps --cpu           # Sort by CPU usage
/ps --mem           # Sort by memory
```

### Agent Configuration

#### `/agents`

Manage agent configurations and behaviors

```
/agents             # List available agents
/agents use careful # Use careful agent mode
/agents use fast    # Use fast agent mode
/agents config      # Show agent settings
```

#### `/model [name]`

Switch AI model

```
/model              # Show current model
/model gpt-4        # Switch to GPT-4
/model claude-3     # Switch to Claude 3
/model --list       # List available models
```

#### `/config` (alias: `/settings`)

Open configuration panel

```
/config             # Open config UI
/config theme dark  # Set theme
/config editor vim  # Set editor preference
/config --export    # Export settings
/config --import    # Import settings
```

### File & Code Understanding

#### `/files`

Show currently tracked/open files

```
/files              # List all tracked files
/files --modified   # Show only modified files
/files --recent     # Recently accessed files
```

#### `/symbols`

Show code symbols in context

```
/symbols            # List all symbols
/symbols functions  # List functions only
/symbols classes    # List classes only
/symbols --unused   # Find unused symbols
```

#### `/deps`

Show project dependencies

```
/deps               # Show all dependencies
/deps --outdated    # Show outdated deps
/deps --security    # Security vulnerabilities
/deps --tree        # Dependency tree
```

### System & Help

#### `/doctor`

Diagnose and verify installation and settings

```
/doctor             # Run all diagnostics
/doctor --fix       # Auto-fix issues
/doctor --verbose   # Detailed diagnostics
```

#### `/bug` (alias: `/feedback`)

Submit feedback about the CLI tool

```
/bug "text wrapping issue"  # Quick bug report
/bug --report              # Open bug report form
/feedback "love the tool!" # Submit feedback
```

#### `/help [topic]`

Show help information

```
/help               # General help
/help commands      # List all commands
/help shortcuts     # Keyboard shortcuts
/help context       # Context management help
```

#### `/tips`

Show tips for effective usage

```
/tips               # Random tip
/tips context       # Context management tips
/tips performance   # Performance tips
```

#### `/version`

Show version information

```
/version            # Show CLI version
/version --check    # Check for updates
```

#### `/exit` (alias: `/quit`, `/q`)

Exit the CLI

```
/exit               # Graceful exit
/exit --force       # Force exit (kill processes)
```

## Smart Context Features

### Implicit Commands (No Slash Needed)

These work naturally in conversation:

- `clear` → `/clear`
- `exit` or `quit` → `/exit`
- `help` → `/help`
- `undo` → `/undo`

### Context-Aware Behaviors

The agent automatically:

- Tracks which files are being discussed
- Maintains symbol tables for code understanding
- Monitors file changes in working directories
- Preserves context across related operations

## Command Shortcuts

Single-letter aliases for frequent commands:

```
/c    → /clear
/h    → /help
/q    → /quit
/u    → /undo
/r    → /redo
```

## Implementation Priority

### Phase 1 (MVP - Week 1-2)

Critical for basic operation:

- Natural language processing
- `/clear`, `/exit`, `/help`
- `/context` (visual display)
- `/undo`, `/redo`
- `/files` (track open files)

### Phase 2 (Core Features - Week 3-4)

Essential workflow features:

- `/compact` (smart summarization)
- `/cost` (token tracking)
- `/add-dir`, `/remove-dir`, `/dirs`
- `/config` (basic settings)
- `/doctor` (diagnostics)

### Phase 3 (Advanced - Week 5-6)

Power user features:

- `/bashes` (background shells)
- `/agents` (agent modes)
- `/symbols`, `/deps`
- `/bug` (feedback system)
- Model switching

## Key Differences from Original Spec

### What We're NOT Doing

- ❌ Git commands (user controls git)
- ❌ Test running (user runs tests)
- ❌ Build commands (user controls builds)
- ❌ File management commands like `/ls`, `/tree`
- ❌ Code generation commands
- ❌ Project initialization

### What We ARE Doing

- ✅ Context management (clear, compact, visualize)
- ✅ Cost tracking (tokens, API calls)
- ✅ Working directory management
- ✅ Background process management
- ✅ Smart undo/redo for file operations
- ✅ Diagnostics and health checks

## Usage Examples

### Typical Workflow

```
> "create a new React component for user settings"
[Agent creates component]

> /context
[Shows context is 45% full]

> "add form validation to the component"
[Agent adds validation]

> /files
[Shows: UserSettings.jsx (modified), validation.js (new)]

> /undo
[Reverts last change if needed]

> "looks good, now add tests"
[Agent writes tests]

> /compact "keep the UserSettings implementation details"
[Clears history but preserves key context]

> /cost
[Session: $0.42, 2,847 tokens]
```

### Managing Long Sessions

```
> /context
[Shows context 85% full - getting close to limit]

> /compact
[Intelligently summarizes conversation, frees up 60% context]

> "continue working on the auth flow"
[Agent has enough context to continue]
```

### Debugging Issues

```
> /doctor
[Checking installation...
 ✓ Node.js 22.0.0
 ✓ Dependencies installed
 ⚠ Large working directory (2GB)
 ✓ API key configured]

> /add-dir src/ --recursive
> /remove-dir node_modules/
[Optimizes working set]
```

## Error Handling

Commands should:

1. Fail gracefully with clear messages
2. Suggest alternatives when appropriate
3. Never lose user work
4. Always be undoable (when modifying files)

## Success Metrics

- `/context` used regularly to manage memory
- `/compact` enables long sessions without restarts
- `/undo` provides safety net for experiments
- `/cost` helps users track spending
- `/doctor` catches issues before they cause problems
