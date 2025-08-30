# CLI Agent Commands Specification

## Command Types

### 1. Natural Language (Primary Interface)

The main interface is natural language - users just type what they want:

- "add a dark mode toggle to the settings page"
- "refactor this function to use async/await"
- "write tests for the auth module"
- "explain how the router works"

### 2. Slash Commands (Quick Actions)

Prefixed with `/` for explicit actions and configuration.

## Core Slash Commands

### Project Management

#### `/init [type]`

Initialize a new project or detect existing project type

```
/init                  # Auto-detect project type
/init node            # Initialize as Node.js project
/init react           # Initialize as React project
/init python          # Initialize as Python project
```

#### `/project [path]`

Switch to a different project or show current project

```
/project              # Show current project info
/project ../other     # Switch to other project
/project ~/work/app   # Switch using absolute path
```

#### `/context [action]`

Manage conversation context

```
/context              # Show current context summary
/context reset        # Clear conversation context
/context save [name]  # Save context checkpoint
/context load [name]  # Load context checkpoint
```

### File Operations

#### `/ls [path]`

List files and directories

```
/ls                   # List current directory
/ls src/              # List specific directory
/ls **/*.js           # List with glob pattern
```

#### `/tree [path] [depth]`

Show directory tree structure

```
/tree                 # Show full tree
/tree src 2           # Show src with depth 2
/tree -i node_modules # Tree ignoring patterns
```

#### `/open [file]`

Open and display file contents

```
/open index.js        # Open specific file
/open src/*.test.js   # Open multiple files
```

#### `/watch [pattern]`

Watch files for changes

```
/watch src/**/*.js    # Watch JavaScript files
/watch stop           # Stop watching
```

### Code Operations

#### `/search [pattern] [path]`

Search for code patterns

```
/search "TODO"        # Search for TODOs
/search /regex/ src/  # Regex search in src
/search -i "error"    # Case-insensitive search
```

#### `/find [type] [name]`

Find symbols, functions, classes

```
/find function login  # Find function named login
/find class User      # Find User class
/find import axios    # Find axios imports
```

#### `/refactor [type]`

Guided refactoring operations

```
/refactor rename [old] [new]  # Rename across project
/refactor extract [selection] # Extract to function
/refactor inline [function]   # Inline function
```

### Git Operations

#### `/git [command]`

Git operations with AI assistance

```
/git status           # Show git status
/git diff             # Show changes
/git commit           # Create commit with AI message
/git branch [name]    # Create/switch branches
/git history [n]      # Show last n commits
```

#### `/commit [message]`

Quick commit with optional message

```
/commit               # AI generates message
/commit "fix: auth"   # Use provided message
```

#### `/pr [title]`

Create pull request

```
/pr                   # AI generates PR from changes
/pr "Add auth"        # Create with title
```

### Testing & Quality

#### `/test [pattern]`

Run tests

```
/test                 # Run all tests
/test auth            # Run auth tests
/test --watch         # Run in watch mode
```

#### `/lint [path]`

Run linter

```
/lint                 # Lint all files
/lint src/            # Lint specific directory
/lint --fix           # Auto-fix issues
```

#### `/check`

Run all quality checks

```
/check                # Run tests, lint, type check
```

### AI & Generation

#### `/generate [type] [spec]`

Generate code from templates

```
/generate component Button    # Generate component
/generate test auth.js        # Generate tests
/generate crud User           # Generate CRUD operations
```

#### `/explain [target]`

Explain code or concepts

```
/explain              # Explain current context
/explain function.js  # Explain specific file
/explain @selected    # Explain selected code
```

#### `/improve [target]`

Suggest improvements

```
/improve              # Improve current file
/improve perf         # Performance improvements
/improve security     # Security improvements
```

### Session Management

#### `/undo [n]`

Undo last operations

```
/undo                 # Undo last operation
/undo 3               # Undo last 3 operations
```

#### `/redo [n]`

Redo operations

```
/redo                 # Redo last undone
/redo 2               # Redo 2 operations
```

#### `/history [n]`

Show command history

```
/history              # Show recent history
/history 20           # Show last 20 commands
/history search term  # Search history
```

#### `/save [name]`

Save session or file state

```
/save                 # Save current session
/save checkpoint-1    # Save with name
```

#### `/load [name]`

Load saved session

```
/load                 # Show saved sessions
/load checkpoint-1    # Load specific session
```

### Configuration

#### `/config [setting] [value]`

Configure CLI settings

```
/config               # Show all settings
/config model gpt-4   # Set AI model
/config theme dark    # Set theme
/config editor vim    # Set editor preference
```

#### `/env [action]`

Environment variables

```
/env                  # Show environment
/env set KEY value    # Set variable
/env load .env.local  # Load env file
```

### Help & Documentation

#### `/help [command]`

Show help information

```
/help                 # General help
/help commit          # Help for specific command
/help shortcuts       # Show keyboard shortcuts
```

#### `/docs [topic]`

Search documentation

```
/docs                 # Open docs browser
/docs react hooks     # Search for topic
```

#### `/tips`

Show tips and best practices

```
/tips                 # Random tip
/tips git             # Git tips
```

### System Commands

#### `/clear`

Clear terminal screen

```
/clear                # Clear screen
```

#### `/reset`

Reset CLI state

```
/reset                # Soft reset (keep context)
/reset --hard         # Hard reset (clear everything)
```

#### `/exit` or `/quit`

Exit the CLI

```
/exit                 # Graceful exit
/quit                 # Same as exit
```

#### `/version`

Show version information

```
/version              # Show CLI version
```

#### `/update`

Check for updates

```
/update               # Check for updates
/update --install     # Install updates
```

## Special Modifiers

### Flags (can be used with commands)

- `--dry-run` - Preview changes without applying
- `--verbose` - Show detailed output
- `--quiet` - Minimal output
- `--force` - Skip confirmations
- `--json` - Output in JSON format

### Shortcuts (without slash)

These work without the slash prefix for convenience:

- `ls` → `/ls`
- `cd` → `/project`
- `clear` → `/clear`
- `exit` → `/exit`
- `help` → `/help`

## Context-Aware Commands

### Selection-Based

When code is being discussed or displayed:

- `/edit` - Edit the current file/selection
- `/run` - Execute current file/selection
- `/copy` - Copy to clipboard
- `/paste` - Paste from clipboard

### Smart Commands

These adapt based on context:

- `/fix` - Fix errors in current context
- `/continue` - Continue previous operation
- `/more` - Show more results/options
- `/less` - Show fewer results/options

## Command Aliases

Common aliases for productivity:

```
/c    → /commit
/p    → /project
/s    → /search
/g    → /git
/t    → /test
/r    → /run
/e    → /edit
/h    → /help
/q    → /quit
```

## Interactive Modes

### `/mode [type]`

Enter special interaction modes:

```
/mode chat            # Pure chat mode (no file ops)
/mode code            # Code-focused mode
/mode review          # Code review mode
/mode debug           # Debugging mode
/mode learn           # Learning/tutorial mode
```

## Chaining Commands

Commands can be chained with `&&`:

```
/test && /commit && /push
/lint --fix && /test && /commit "fix: linting"
```

## Command Completion

All commands support tab completion:

- Command names
- File paths
- Git branches
- Project names
- Config options

## Error Handling

If a command fails or is ambiguous:

1. Show clear error message
2. Suggest similar commands
3. Offer to show help
4. Maintain context (don't lose work)

## Examples of Natural Language vs Commands

Natural language (preferred for complex tasks):

```
> "create a new React component called UserProfile with props for name and avatar"
> "refactor all console.log statements to use a proper logger"
> "add error handling to all async functions"
```

Slash commands (preferred for quick actions):

```
> /test
> /commit
> /git status
> /config model gpt-4
```

## Implementation Priority

### Phase 1 (MVP)

- Natural language processing
- `/help`, `/exit`, `/clear`
- `/ls`, `/open`, `/search`
- `/git status`, `/git commit`
- `/test`, `/lint`

### Phase 2

- `/project`, `/context`
- `/undo`, `/redo`
- `/generate`, `/explain`
- `/config`, `/save`, `/load`

### Phase 3

- `/refactor`, `/improve`
- `/mode`, `/watch`
- Command chaining
- Advanced git operations
