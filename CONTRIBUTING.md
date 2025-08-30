# Contributing to fffloyd CLI

Thank you for your interest in contributing to fffloyd! This guide will help you get started.

## Development Setup

### Prerequisites

- Node.js 24.0.0 or higher
- npm 10.0.0 or higher
- Git
- A code editor (VS Code recommended)

### Getting Started

```bash
# Fork and clone the repository
git clone https://github.com/YOUR_USERNAME/fffloyd.git
cd fffloyd

# Install dependencies (minimal)
npm install

# Run in development mode
npm run dev

# Run tests
npm test
```

## Development Guidelines

### Code Style

#### JavaScript Standards

- Use ES2024+ features
- Pure JavaScript only (no TypeScript)
- ES modules (`import`/`export`)
- Async/await for asynchronous code
- No semicolons (optional, but be consistent)

#### Naming Conventions

```javascript
// Classes: PascalCase
class CommandProcessor { }

// Functions and variables: camelCase
function processCommand() { }
const maxTokens = 100000;

// Constants: UPPER_SNAKE_CASE
const MAX_HISTORY_SIZE = 10000;

// Private methods: prefix with underscore
_privateMethod() { }
```

#### Function Parameters

Always use single options object for functions with multiple parameters:

```javascript
// Good
function processFile(opts) {
  const { path, encoding = 'utf8', backup = true } = opts;
}

// Bad
function processFile(path, encoding, backup) {}
```

### Documentation

#### JSDoc Comments

All public functions must have JSDoc comments:

```javascript
/**
 * Processes user input and executes appropriate command
 * @param {Object} opts - Options object
 * @param {string} opts.input - User input string
 * @param {boolean} [opts.silent=false] - Suppress output
 * @returns {Promise<string>} Command result
 */
async function processCommand(opts) {
  // Implementation
}
```

### Testing

#### Test Requirements

- Write tests for all new features
- Maintain 80% code coverage minimum
- Use Node.js built-in test runner
- No external testing frameworks

#### Test Structure

```javascript
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';

describe('Feature', () => {
  test('should do something', async () => {
    // Arrange
    const input = 'test';

    // Act
    const result = await process(input);

    // Assert
    assert.equal(result, 'expected');
  });
});
```

### Performance

#### Performance Requirements

- Startup time < 30ms
- Keystroke response < 50ms
- Memory usage < 20MB idle
- No memory leaks

#### Performance Testing

```javascript
import { performance } from 'perf_hooks';

const start = performance.now();
// Code to measure
const duration = performance.now() - start;
assert.ok(duration < 100, `Operation took ${duration}ms`);
```

## Project Structure

### File Organization

```
fffloyd/
├── lib/           # Core modules
├── test/          # Test files
├── docs/          # Documentation
└── bin/           # Executable entry
```

### Module Guidelines

- One primary export per file
- Keep files under 500 lines
- Group related functionality
- Clear separation of concerns

## Dependency Policy

### Allowed Dependencies

- **No AI SDK needed** (using native fetch for OpenRouter API)
- `picocolors` (if needed for colors)
- Development only: `prettier`, `eslint`

### Prohibited Dependencies

- ❌ CLI frameworks (Commander, Yargs)
- ❌ Testing frameworks (Jest, Mocha)
- ❌ Utility libraries (lodash)
- ❌ Build tools (webpack, rollup)
- ❌ TypeScript

### Adding Dependencies

Before adding any dependency:

1. Check if Node.js built-in modules suffice
2. Verify zero or minimal sub-dependencies
3. Check bundle size (< 100KB)
4. Verify active maintenance
5. Get approval in PR

## Pull Request Process

### Before Submitting

1. **Test your changes**

   ```bash
   npm test
   npm run lint
   npm run format
   ```

2. **Check performance**

   ```bash
   npm run test:performance
   ```

3. **Update documentation**
   - Update relevant .md files
   - Add JSDoc comments
   - Update CHANGELOG.md

### PR Guidelines

#### PR Title Format

```
type: brief description

Examples:
feat: add context compression
fix: resolve memory leak in file watcher
docs: update installation guide
perf: optimize render loop
test: add context manager tests
```

#### PR Description Template

```markdown
## Description

Brief description of changes

## Type of Change

- [ ] Bug fix
- [ ] New feature
- [ ] Performance improvement
- [ ] Documentation update

## Testing

- [ ] Tests pass locally
- [ ] Added new tests
- [ ] Performance benchmarks pass

## Checklist

- [ ] Code follows style guidelines
- [ ] Self-review completed
- [ ] Documentation updated
- [ ] No new dependencies added
```

### Review Process

1. Automated tests must pass
2. At least one maintainer review
3. Performance benchmarks must pass
4. No decrease in code coverage

## Issue Guidelines

### Bug Reports

```markdown
**Description**
Clear description of the bug

**To Reproduce**

1. Steps to reproduce
2. The behavior

**Expected Behavior**
What should happen

**Environment**

- OS: [e.g., macOS 14.0]
- Node.js: [e.g., 24.0.0]
- fffloyd version: [e.g., 1.0.0]

**Additional Context**
Any other relevant information
```

### Feature Requests

```markdown
**Problem**
What problem does this solve?

**Solution**
Proposed solution

**Alternatives**
Other approaches considered

**Additional Context**
Any other relevant information
```

## Development Workflow

### Branch Strategy

```bash
# Create feature branch
git checkout -b feature/your-feature

# Create fix branch
git checkout -b fix/issue-description

# Keep branch updated
git rebase main
```

### Commit Messages

Follow conventional commits:

```
feat: add new feature
fix: resolve bug
docs: update documentation
style: formatting changes
refactor: code restructuring
perf: performance improvements
test: add or update tests
chore: maintenance tasks
```

### Running Locally

```bash
# Development mode with file watching
npm run dev

# Test specific file
node --test test/unit/cli.test.js

# Test with coverage
npm run test:coverage

# Lint code
npm run lint

# Format code
npm run format
```

## Code of Conduct

### Our Standards

- Be respectful and inclusive
- Welcome newcomers
- Accept constructive criticism
- Focus on what's best for the project
- Show empathy

### Unacceptable Behavior

- Harassment or discrimination
- Trolling or insulting comments
- Public or private harassment
- Publishing private information
- Unprofessional conduct

## Getting Help

### Resources

- [Documentation](./README.md)
- [Architecture Guide](./ARCHITECTURE.md)
- [Implementation Guide](./IMPLEMENTATION.md)
- [GitHub Issues](https://github.com/floydnoel/floyd/issues)

### Contact

- Open an issue for bugs/features
- Start a discussion for questions
- Email: fffloyd@example.com (for security issues)

## Recognition

Contributors will be recognized in:

- CONTRIBUTORS.md file
- Release notes
- Project documentation

## License

By contributing, you agree that your contributions will be licensed under the MIT License.
