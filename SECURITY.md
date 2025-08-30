# Floyd CLI - Security Documentation

## Security Philosophy

Floyd is designed with security as a core principle. We follow the principle of least privilege and defense in depth.

## API Key Security

### Storage

- **Location**: `~/.floyd/config.json` in user home directory
- **Permissions**: 600 (read/write for owner only)
- **Directory Permissions**: 700 for `~/.floyd/`
- **Never Committed**: `.floyd/` added to global gitignore

### Protection Mechanisms

```javascript
// lib/secure-config.js
export class SecureConfig {
  static async save(config) {
    const configDir = join(homedir(), '.floyd');
    const configPath = join(configDir, 'config.json');

    // Secure directory
    await mkdir(configDir, { recursive: true, mode: 0o700 });

    // Write with restricted permissions
    await writeFile(configPath, JSON.stringify(config, null, 2));
    await chmod(configPath, 0o600);
  }

  static sanitizeForLogging(config) {
    return {
      ...config,
      apiKey: config.apiKey ? 'sk-or-***' : undefined,
    };
  }
}
```

### Environment Variables

For CI/CD and automated environments:

- `FLOYD_API_KEY` - Override config file
- `FLOYD_CONFIG_PATH` - Custom config location
- Never log environment variables

## File System Security

### Path Traversal Prevention

```javascript
import { resolve, relative } from 'path';

export function validatePath(requestedPath, basePath = process.cwd()) {
  const resolved = resolve(basePath, requestedPath);
  const rel = relative(basePath, resolved);

  // Prevent traversal outside base
  if (rel.startsWith('..')) {
    throw new Error('Path traversal detected');
  }

  return resolved;
}
```

### Safe File Operations

- Always use atomic writes (write to temp, then rename)
- Validate all file paths before operations
- Check file permissions before read/write
- Create backups before modifications
- Never execute user input as shell commands

### Gitignore Respect

```javascript
// Always check gitignore before operations
import { minimatch } from 'minimatch';

export async function isIgnored(path) {
  const gitignore = await readGitignore();
  return gitignore.some((pattern) => minimatch(path, pattern));
}
```

## Network Security

### HTTPS Only

- All API calls use HTTPS
- Certificate validation enabled by default
- No HTTP fallback

### Request Headers

```javascript
const headers = {
  Authorization: `Bearer ${apiKey}`,
  'Content-Type': 'application/json',
  'User-Agent': 'Floyd-CLI/1.0.0',
  // Never send sensitive data in headers
};
```

### Rate Limiting

- Exponential backoff on 429 responses
- Maximum retry limits
- Circuit breaker pattern for repeated failures

## Input Validation

### Command Injection Prevention

```javascript
// Never use shell execution with user input
// Bad:
exec(`git ${userInput}`); // NEVER DO THIS

// Good:
import { spawn } from 'child_process';
spawn('git', ['status'], { shell: false });
```

### Prompt Injection Prevention

- Sanitize user input before sending to AI
- Clear separation between system prompts and user input
- Validate AI responses before file operations

## Data Privacy

### What Floyd Never Does

- ❌ Never sends code to third parties without consent
- ❌ Never stores API responses permanently
- ❌ Never logs sensitive information
- ❌ Never shares usage data without opt-in
- ❌ Never executes code without user approval

### What Floyd Does

- ✅ All AI requests go directly to OpenRouter
- ✅ Temporary caching in memory only
- ✅ Clear indication when sending code to AI
- ✅ User controls all file operations
- ✅ Local-only configuration

## Secure Coding Practices

### Dependencies

- Minimal dependencies (currently zero for runtime)
- Regular security audits with `npm audit`
- No use of `eval()` or `Function()` constructor
- No dynamic requires

### Error Handling

```javascript
// Never expose internal errors to user
try {
  await riskyOperation();
} catch (error) {
  // Log full error internally
  logger.error('Operation failed:', error);

  // Return sanitized error to user
  throw new UserError('Operation failed. Please try again.');
}
```

## Security Checklist for Contributors

### Before Committing

- [ ] No API keys or secrets in code
- [ ] No hardcoded paths or URLs (except OpenRouter API)
- [ ] All file paths validated
- [ ] No shell execution with user input
- [ ] Error messages don't leak sensitive info
- [ ] New dependencies reviewed and justified

### Before Release

- [ ] Run `npm audit` and fix vulnerabilities
- [ ] Test with malicious input
- [ ] Verify file permissions are correct
- [ ] Check for accidental logging of sensitive data
- [ ] Review all external API calls

## Vulnerability Reporting

### Responsible Disclosure

If you discover a security vulnerability:

1. **DO NOT** create a public GitHub issue
2. Email security@floyd.dev with:
   - Description of the vulnerability
   - Steps to reproduce
   - Potential impact
   - Suggested fix (if any)

We will respond within 48 hours and work on a fix.

### Security Updates

- Security patches released as soon as possible
- Users notified through the tool
- Automatic update prompts for critical issues

## Compliance

### GDPR/Privacy

- No personal data collected without consent
- API keys stored locally only
- Right to deletion (simple config file removal)
- No telemetry by default

### Open Source Security

- All code open source and auditable
- Security reviews welcome
- Transparent about data handling
- Community-driven security improvements

## Threat Model

### Potential Threats

1. **API Key Theft** - Mitigated by secure storage and permissions
2. **Path Traversal** - Mitigated by path validation
3. **Command Injection** - Mitigated by no shell execution
4. **Prompt Injection** - Mitigated by input sanitization
5. **Network Interception** - Mitigated by HTTPS only
6. **Malicious Dependencies** - Mitigated by minimal dependencies

### Security Boundaries

- Floyd runs with user privileges only
- No elevated permissions required
- Isolated configuration per user
- No network services exposed

## Audit Log

### Security Reviews

- Initial review: [Date]
- Last review: [Date]
- Next scheduled: [Quarterly]

### Known Issues

- None at this time

## Security Contact

**Email**: security@floyd.dev
**Response Time**: Within 48 hours
**PGP Key**: Available at https://floyd.dev/security.asc
