# fffloyd - AI Agent Context

_This file contains project context for AI assistants. Generated on 2025-08-31T12:00:04.143Z_

## Project Description

AI-powered coding assistant CLI with natural language interface

## Project Type

Node.js

## Project Structure

### Main Directories

- `test/`
- `bin/`
- `lib/`

### Entry Points

- `lib/index.js`
- `./bin/fffloyd.js`
- `./bin/fffloyd.js`
- `index.js`

## Dependencies

### Dev Dependencies

@eslint/js, eslint, eslint-config-prettier, eslint-plugin-prettier, husky, lint-staged, prettier

### Node Version

> =22.0.0

## Available Scripts

- `npm run start`: node bin/fffloyd.js
- `npm run test`: node --test
- `npm run test:watch`: node --test --watch
- `npm run lint`: eslint .
- `npm run lint:fix`: eslint . --fix
- `npm run format`: prettier --write .
- `npm run format:check`: prettier --check .
- `npm run prepare`: husky

## Git Information

- Branch: fn/tool-9
- Remote: git@github.com:floydnoel/floyd.git
- Last Commit: afc903d secure key input
- Total Commits: 20

## Key Files

### Documentation

- `README.md`
- `CONTRIBUTING.md`
- `CHANGELOG.md`

### Configuration

- `package.json`
- `eslint.config.js`
- `.prettierrc`

### Tests

- `test`

## Code Conventions

- Style Tools: ESLint, Prettier, EditorConfig
- File Naming: kebab-case

## Development Philosophy

This project follows strict development principles. See `CODING_PHILOSOPHY.md` for full details.

### Core Principles

1. **ZERO DEPENDENCIES** - Use Node.js built-in modules ONLY
2. **Modern Node.js** - ES modules, async/await, Node.js 22+ features
3. **Simple Architecture** - Avoid event emitters and reactive patterns
4. **Hide Complexity** - Simple APIs that "just work"
5. **Direct Implementation** - Write actual code, don't describe

### Key Rules for AI Agents

- **DO NOT** add npm packages - implement functionality yourself
- **DO NOT** use callbacks or .then() - use async/await
- **DO NOT** use CommonJS - use ES modules (import/export)
- **DO NOT** create event emitter chains - use direct function calls
- **DO NOT** expose complex configuration - provide simple APIs with defaults

### Implementation Pattern

When implementing features:

1. First explore the codebase with `ls`, `cat`, `grep`
2. Write actual code using heredocs:
   ```bash
   cat > filename.js << 'EOF'
   // Your implementation here
   EOF
   ```
3. Follow existing patterns but apply philosophy principles
4. Test your implementation works

## AI Assistant Instructions

When working with this project:

1. Read `CODING_PHILOSOPHY.md` FIRST before implementing anything
2. Follow the zero-dependency philosophy strictly
3. Use modern JavaScript features (Node.js 22+)
4. Keep APIs simple and hide complexity
5. Actually implement features - don't just describe them
6. Run tests with `npm test` before committing changes
7. Run linter with `npm run lint` to check code style
8. Write code that reads like documentation
