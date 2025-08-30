# fffloyd CLI - AI-Powered Coding Assistant

## Overview

fffloyd is a high-performance, minimal-dependency CLI tool that helps developers write code through natural language interactions. Built with pure Node.js 24 and designed to preserve the native terminal experience while providing powerful AI assistance through OpenRouter's unified API.

## Core Philosophy

- **Natural language first** - Describe what you want to build in plain English
- **Zero-dependency approach** - Minimal external dependencies for maximum performance
- **Terminal-native** - Preserves all standard terminal keybindings and behaviors
- **User in control** - Assistant helps but doesn't automate git/test/build operations
- **Performance-focused** - 60+ FPS, < 50ms response time, < 20MB memory footprint

## Quick Start

```bash
# Install (requires Node.js 22+)
npm install -g fffloyd

# Start the CLI
f

# Start coding with natural language
> "create a React component for user settings"
> "add form validation"
> "write tests for this component"
```

## Key Features

### Natural Language Interface

- Write code by describing what you want
- Refactor existing code with simple instructions
- Get explanations and documentation
- Fix errors and improve performance

### Smart Context Management

- Visual context usage display with `/context`
- Intelligent conversation compression with `/compact`
- Automatic file tracking and symbol awareness
- Cost tracking for API usage across all models

### Performance

- **< 30ms startup time**
- **< 50ms keystroke latency**
- **60+ FPS rendering**
- **< 20MB idle memory**
- **Zero memory leaks**

### Terminal Integration

- Preserves ALL native keybindings (Ctrl-A, Ctrl-E, Ctrl-K, etc.)
- Full readline support with history
- Tab completion
- Native copy/paste (kill ring)

## Commands

fffloyd primarily uses natural language, with slash commands for CLI management:

### Essential Commands

- `/help` - Show help
- `/exit` - Exit fffloyd
- `/clear` - Clear conversation history
- `/context` - View context usage
- `/compact` - Compress conversation intelligently
- `/undo` - Undo file changes
- `/cost` - View session cost
- `/model` - Switch between available AI models

See [COMMANDS.md](COMMANDS.md) for full command reference.

## Requirements

- **Node.js 24.0.0** or higher
- **npm 10.0.0** or higher
- macOS, Linux, or Windows (with WSL)
- OpenRouter API key (access to 100+ models including Claude, GPT-4, Gemini, Llama, etc.)

## Documentation

- [REQUIREMENTS.md](REQUIREMENTS.md) - Detailed functional and technical requirements
- [ARCHITECTURE.md](ARCHITECTURE.md) - System architecture and design
- [COMMANDS.md](COMMANDS.md) - Complete command reference
- [IMPLEMENTATION.md](IMPLEMENTATION.md) - Technical implementation details
- [TESTING.md](TESTING.md) - Testing strategy and guidelines
- [PERFORMANCE.md](PERFORMANCE.md) - Performance requirements and optimizations

## Project Structure

```
fffloyd/
├── index.js              # Entry point
├── lib/
│   ├── cli.js           # CLI loop and readline interface
│   ├── ai.js            # AI provider integration
│   ├── context.js       # Context management
│   ├── commands.js      # Command processing
│   ├── files.js         # File operations
│   ├── terminal.js      # Terminal rendering
│   └── utils.js         # Utility functions
├── test/
│   └── *.test.js        # Test files
└── package.json         # Minimal dependencies
```

## Development Status

**Current Phase**: Planning & Architecture

### Timeline

- **Week 1-2**: MVP - Core CLI with natural language and basic commands
- **Week 3-4**: Context management, file operations, undo/redo
- **Week 5-6**: Advanced features, optimizations, polish

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for development setup and guidelines.

## License

MIT

## Support

- GitHub Issues: [github.com/fffloydnoel/fffloyd](https://github.com/floydnoel/fffloyd)
- Documentation: [docs.fffloyd.dev](https://docs.fffloyd.dev)
