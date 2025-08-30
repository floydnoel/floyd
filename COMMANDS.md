# fffloyd Commands Reference

fffloyd supports both natural language interaction and slash commands for specific actions.

## Natural Language Mode

Simply type naturally to interact with the AI assistant:

```
> create a function to validate email addresses
> explain how this authentication flow works
> help me debug this error message
> refactor this code to use async/await
> tell me about this repo
```

## Multi-line Input

Use triple backticks to enter multi-line mode:

````
> ```
... paste your code here
... across multiple lines
... ```
````

## Slash Commands

All commands start with `/` and provide specific functionality:

### Core Commands

#### `/help`

Show all available commands and their descriptions.

#### `/exit` or `/quit`

Exit fffloyd and save session statistics.

#### `/clear`

Clear the terminal screen.

### Context Management

#### `/context`

Display current context usage, including:

- Number of messages in conversation
- Token count and usage percentage
- Maximum token limit

#### `/compact`

Compress conversation history to free up context space. This:

- Summarizes older messages
- Keeps recent messages intact
- Preserves important context

#### `/copy [file]`

Copy the entire conversation context to clipboard.

- `/copy` - Copy to system clipboard
- `/copy file` - Save to a timestamped file (fffloyd-context-[timestamp].txt)

### AI Model Management

#### `/model [model-name]`

Switch to a different AI model.

- Without arguments: Shows current model
- With model name: Switches to specified model
- Example: `/model anthropic/claude-3.5-sonnet`

#### `/models`

List all available AI models with:

- Model names and IDs
- Context window sizes
- Pricing information

### File Operations

#### `/undo`

Undo the last file operation (write, edit, delete).

#### `/save [filename]`

Save the current conversation to a JSON file.

- Without filename: Auto-generates filename with timestamp
- With filename: Uses specified name

#### `/load <filename>`

Load a previously saved conversation from a JSON file.

### Configuration

#### `/config apikey`

Update your OpenRouter API key.

#### `/config --reset`

Reset all settings to defaults (requires confirmation).

### Repository Tools

#### `/init`

Scan the current repository and generate an AGENTS.md file containing:

- Project structure and metadata
- Dependencies and scripts
- Code conventions
- Testing setup
- Git information

This file is automatically included in AI conversations to provide project context.

### Session Information

#### `/cost`

Display current session costs:

- Tokens used
- Estimated cost
- Model pricing information

#### `/perf`

Show performance metrics:

- Startup time
- Memory usage
- Response times

#### `/cache [stats|clear]`

Manage response cache:

- `/cache` - Show cache status
- `/cache stats` - Display detailed cache statistics
- `/cache clear` - Clear all cached responses

#### `/exit` (aliases: `/quit`, `/q`)

Exit fffloyd.

```
/exit         # Graceful exit
/exit --force # Force exit (kill processes)
```

## Smart Features

## Command Tips

1. **Tab Completion**: Press Tab to auto-complete commands
2. **Command History**: Use arrow keys to navigate through previous commands
3. **Case Insensitive**: Commands work in any case (`/help` or `/HELP`)
4. **Partial Matching**: Some commands accept partial matches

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
