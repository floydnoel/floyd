# Changelog

All notable changes to fffloyd CLI will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Initial release of fffloyd CLI
- Natural language code generation interface
- OpenRouter integration for 100+ AI models
- Smart context management with visual display
- Intelligent conversation compression
- Cost tracking across all models
- Undo/redo for file operations
- First-time setup wizard
- Secure API key storage
- Model switching with `/model` command
- Session persistence
- Terminal keybinding preservation
- 60+ FPS rendering performance
- Atomic file operations with backups
- Streaming AI responses

### Performance

- < 30ms cold startup time
- < 50ms keystroke latency
- < 20MB idle memory usage
- Zero memory leaks over extended sessions

### Security

- Secure config storage with 600 permissions
- Path traversal prevention
- No shell command execution with user input
- HTTPS-only API calls

## [1.0.0] - TBD

### Initial Release

- Core CLI functionality
- Natural language processing
- File operations
- Context management
- OpenRouter integration
- Setup wizard
- Basic commands (/help, /exit, /clear, /context, /compact, /undo, /cost, /model)

---

## Version History Format

### [VERSION] - YYYY-MM-DD

### Added

- New features

### Changed

- Changes to existing functionality

### Deprecated

- Features marked for removal

### Removed

- Removed features

### Fixed

- Bug fixes

### Security

- Security improvements

---

## Release Types

### Major (X.0.0)

- Breaking changes
- Major feature additions
- Significant architectural changes

### Minor (0.X.0)

- New features
- Non-breaking improvements
- Performance enhancements

### Patch (0.0.X)

- Bug fixes
- Security patches
- Documentation updates

---

## Commit Message Format

```
type(scope): subject

body

footer
```

Types:

- feat: New feature
- fix: Bug fix
- docs: Documentation
- style: Formatting
- refactor: Code restructuring
- perf: Performance improvement
- test: Testing
- chore: Maintenance

Example:

```
feat(ai): add support for Llama 3.1 models

Added integration for Meta's Llama 3.1 family of models through
OpenRouter API, including 8B, 70B, and 405B variants.

Closes #123
```
