# fffloyd CLI - Command Reference

## Primary Interface: Natural Language

fffloyd is designed to understand natural language requests. Simply describe what you want to build:

```
> "create a React component for user profile with avatar and bio"
> "add form validation to the email field"
> "refactor this function to use async/await"
> "write unit tests for the auth module"
> "explain how this router works"
> "fix the TypeScript errors in this file"
```

## Slash Commands

Slash commands are used for CLI management and control, not for coding tasks.

### Context Management

#### `/clear` (aliases: `/reset`, `/c`)

Clear conversation history and free up context.

```
/clear              # Clear all history, start fresh
/clear --keep-files # Clear chat but remember open files
```

#### `/compact [instructions]`

Intelligently compress conversation history while preserving important context.

```
/compact                           # Auto-summarize important points
/compact "keep auth implementation" # Guided summary with focus
/compact --aggressive              # Maximum compression
```

#### `/context`

Display visual representation of context usage.

```
/context           # Show context usage as colored grid
/context --details # Show what's using context
/context --free    # Show available context
```

### Session Management

#### `/cost`

Track API usage and costs.

```
/cost            # Current session cost and tokens
/cost --detailed # Breakdown by model/operation
/cost --history  # Historical costs
```

#### `/undo [n]` (alias: `/u`)

Undo file operations (not git operations).

```
/undo           # Undo last file change
/undo 3         # Undo last 3 file changes
/undo --preview # Show what would be undone
```

#### `/redo [n]` (alias: `/r`)

Redo previously undone operations.

```
/redo   # Redo last undone change
/redo 2 # Redo 2 changes
```

### File & Directory Management

#### `/files`

Show currently tracked or modified files.

```
/files            # List all tracked files
/files --modified # Show only modified files
/files --recent   # Recently accessed files
```

#### `/add-dir [path]`

Add directory to working set.

```
/add-dir src/            # Add src to working set
/add-dir ../lib          # Add external library
/add-dir --recursive src # Add with all subdirectories
```

#### `/remove-dir [path]`

Remove directory from working set.

```
/remove-dir tests/ # Stop monitoring tests
/remove-dir --all  # Clear all directories
```

#### `/dirs`

List current working directories.

```
/dirs        # Show all monitored directories
/dirs --tree # Show as tree structure
```

### System & Configuration

#### `/config` (alias: `/settings`)

Configure fffloyd settings.

```
/config             # Show current configuration
/config theme dark  # Set theme
/config --export    # Export settings
/config --import    # Import settings
```

#### `/model [name]`

Switch between 100+ available AI models via OpenRouter.

```
/model                           # Show current model and list available
/model claude-3.5-sonnet         # Switch to Claude 3.5 Sonnet
/model gpt-4-turbo               # Switch to GPT-4 Turbo
/model gemini-pro-1.5            # Switch to Gemini Pro 1.5
/model llama-3.1-405b            # Switch to Llama 3.1 405B
/model --list                    # List all available models with pricing
/model --search "fast"           # Search for models by capability
```

#### `/doctor`

Diagnose and verify installation.

```
/doctor           # Run all diagnostics
/doctor --fix     # Auto-fix issues
/doctor --verbose # Detailed diagnostics
```

#### `/help [topic]` (alias: `/h`)

Show help information.

```
/help          # General help
/help commands # List all commands
/help context  # Context management help
```

#### `/tips`

Show usage tips.

```
/tips             # Random tip
/tips context     # Context management tips
/tips performance # Performance tips
```

#### `/version`

Show version information.

```
/version         # Show fffloyd version
/version --check # Check for updates
```

#### `/exit` (aliases: `/quit`, `/q`)

Exit fffloyd.

```
/exit         # Graceful exit
/exit --force # Force exit (kill processes)
```

## Smart Features

### Implicit Commands

These work without the slash prefix:

- `clear` → `/clear`
- `exit` or `quit` → `/exit`
- `help` → `/help`
- `undo` → `/undo`

### Context Awareness

fffloyd automatically:

- Tracks which files are being discussed
- Maintains symbol tables for code understanding
- Monitors file changes in working directories
- Preserves context across related operations

### Command Shortcuts

Single-letter aliases for frequent commands:

- `/c` → `/clear`
- `/h` → `/help`
- `/q` → `/quit`
- `/u` → `/undo`
- `/r` → `/redo`

## Usage Examples

### Starting a New Feature

```
> "create a new React component for user settings"
[fffloyd creates UserSettings.jsx]

> "add a form with email and password fields"
[fffloyd adds form to component]

> /files
[Shows: UserSettings.jsx (modified)]

> "add validation for the email field"
[fffloyd adds validation logic]

> /context
[Shows context is 35% full]
```

### Managing Long Sessions

```
> /context
[Shows context 85% full - getting close to limit]

> /compact "keep the authentication implementation"
[Compresses history, frees up 60% context]

> "now let's add the profile update feature"
[fffloyd continues with plenty of context available]
```

### Experimenting Safely

```
> "refactor this to use hooks instead of classes"
[fffloyd refactors the component]

> "actually, that's not quite right"

> /undo
[Reverts to previous version]

> "let's try a different approach..."
[fffloyd tries alternative implementation]
```

### Tracking Costs

```
> /cost
Session: 2h 15m
Tokens: 45,283
Cost: $1.24

> /cost --detailed
Input tokens:  23,492 ($0.47)
Output tokens: 21,791 ($0.77)
Cache hits: 12 (saved $0.15)
```

## Important Notes

### What fffloyd Does NOT Do

fffloyd is an assistant, not an automation tool. It does NOT:

- Run git commands (you control version control)
- Execute tests (you run your test suite)
- Run build commands (you control builds)
- Deploy code (you handle deployment)

### What fffloyd DOES Do

fffloyd helps you:

- Write code through natural language
- Understand existing code
- Refactor and improve code
- Fix errors and bugs
- Generate tests and documentation
- Manage conversation context efficiently

## Best Practices

1. **Use natural language for coding tasks** - It's more flexible than commands
2. **Monitor context usage** - Use `/context` regularly in long sessions
3. **Compress when needed** - Use `/compact` to continue long tasks
4. **Preview before applying** - fffloyd shows changes before making them
5. **Use undo fearlessly** - Experiment knowing you can always revert

## Keyboard Shortcuts

fffloyd preserves all standard terminal keybindings:

- **Ctrl-A** - Beginning of line
- **Ctrl-E** - End of line
- **Ctrl-K** - Kill to end of line
- **Ctrl-U** - Kill to beginning of line
- **Ctrl-Y** - Yank (paste) killed text
- **Ctrl-W** - Delete word
- **Ctrl-C** - Cancel current operation
- **Ctrl-D** - Exit (on empty line)
- **Ctrl-L** - Clear screen
- **Ctrl-R** - Search history
- **Tab** - Auto-complete
