# fffloyd CLI - Security Documentation

## Security Philosophy

fffloyd is designed with security as a core principle. We follow the principle of least privilege and defense in depth.

## Executive Summary

fffloyd CLI implements directory containment to restrict file operations to the working directory where it's invoked. While core security features are in place, there are known limitations that users should be aware of:

### ✅ Current Security Features

- **Directory containment**: Cannot access files outside working directory
- **Sensitive file protection**: Blocks access to .ssh/, .aws/, .env files
- **Secure API key storage**: Mode 0600 permissions
- **Path traversal prevention**: Blocks ../ attempts
- **HTTPS only**: All API calls encrypted
- **Atomic file operations**: With rollback capability

### ⚠️ Known Security Limitations

1. **Symlink following** (Medium Risk): May follow symlinks pointing outside directory
2. **Command execution** (High Risk if exploited): AI-generated shell commands not sandboxed
3. **Network access** (Medium Risk): No domain restrictions for network requests
4. **Resource limits** (Low Risk): No CPU/memory usage limits

See "Known Issues" section for detailed mitigations.

## API Key Security

### Storage

- **Location**: `~/.fffloyd/config.json` in user home directory
- **Permissions**: 600 (read/write for owner only)
- **Directory Permissions**: 700 for `~/.fffloyd/`
- **Never Committed**: `.fffloyd/` added to global gitignore

### Protection Mechanisms

```javascript
// lib/secure-config.js
export class SecureConfig {
  static async save(config) {
    const configDir = join(homedir(), '.fffloyd');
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

- `FFFLOYD_API_KEY` - Override config file
- `FFFLOYD_CONFIG_PATH` - Custom config location
- Never log environment variables

## File System Security

### Path Traversal Prevention

**Current Implementation**: `lib/file-handler.js` (lines 120-128)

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

**⚠️ Known Limitation - Symlink Following**:
The current implementation may follow symbolic links that point outside the contained directory. This is a medium-risk vulnerability that should be addressed.

**Recommended Enhancement**:

```javascript
async function validatePath(filepath) {
  const normalizedPath = resolve(filepath);
  const allowedBase = resolve(process.cwd());

  // Absolute containment check
  if (!normalizedPath.startsWith(allowedBase)) {
    throw new Error('Access denied: Outside working directory');
  }

  // Check for symlinks (SECURITY: Prevents symlink attacks)
  const stats = await lstat(normalizedPath);
  if (stats.isSymbolicLink()) {
    const target = await readlink(normalizedPath);
    // Recursive validation of symlink target
    return validatePath(target);
  }

  return normalizedPath;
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

**⚠️ Known Limitation - Unrestricted Network Access**:
No restrictions currently exist on network requests made by the application or generated code.

**Risks**:

- Data exfiltration via API calls
- Downloading malicious content
- Unrestricted OpenRouter API usage

**Recommended Network Restrictions**:

```javascript
const ALLOWED_DOMAINS = ['openrouter.ai', 'api.github.com', 'registry.npmjs.org'];

// Monkey-patch fetch for domain restrictions
const originalFetch = global.fetch;
global.fetch = async (url, ...args) => {
  const urlObj = new URL(url);
  if (!ALLOWED_DOMAINS.includes(urlObj.hostname)) {
    throw new Error(`Network access denied: ${urlObj.hostname}`);
  }
  return originalFetch(url, ...args);
};
```

### Request Headers

```javascript
const headers = {
  Authorization: `Bearer ${apiKey}`,
  'Content-Type': 'application/json',
  'User-Agent': 'fffloyd/1.0.0',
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

**⚠️ Known Limitation - Unrestricted Command Execution**:
While AI-generated commands don't directly use user input, the generated shell commands are not currently sandboxed. This presents a high risk if malicious commands are generated.

**Attack Vectors**:

- Commands with pipes/redirects could write outside the contained directory
- Network commands (curl, wget) are unrestricted
- System commands could modify system state

**Recommended Mitigations**:

```javascript
const ALLOWED_COMMANDS = ['ls', 'cat', 'echo', 'pwd', 'npm', 'node', 'git'];

const DANGEROUS_PATTERNS = [
  'rm -rf',
  '>',
  '>>',
  '|',
  '&&',
  ';',
  '`',
  'sudo',
  'chmod',
  'chown',
  '../',
];

function validateCommand(cmd) {
  const baseCommand = cmd.split(' ')[0];

  // Whitelist approach
  if (!ALLOWED_COMMANDS.includes(baseCommand)) {
    throw new Error(`Command not allowed: ${baseCommand}`);
  }

  // Check for dangerous patterns
  if (DANGEROUS_PATTERNS.some((pattern) => cmd.includes(pattern))) {
    throw new Error('Dangerous command pattern detected');
  }

  return cmd;
}
```

### Prompt Injection Prevention

- Sanitize user input before sending to AI
- Clear separation between system prompts and user input
- Validate AI responses before file operations

## Data Privacy

### What fffloyd Never Does

- ❌ Never sends code to third parties without consent
- ❌ Never stores API responses permanently
- ❌ Never logs sensitive information
- ❌ Never shares usage data without opt-in
- ❌ Never executes code without user approval

### What fffloyd Does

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
2. Email security@fffloyd.dev with:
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

1. **API Key Theft** - ✅ Mitigated by secure storage and permissions
2. **Path Traversal** - ✅ Mitigated by path validation
3. **Command Injection** - ⚠️ Partially mitigated (no direct user input execution, but AI commands not sandboxed)
4. **Prompt Injection** - ✅ Mitigated by input sanitization
5. **Network Interception** - ✅ Mitigated by HTTPS only
6. **Malicious Dependencies** - ✅ Mitigated by minimal dependencies
7. **Symlink Attacks** - ⚠️ Not currently mitigated (known issue)
8. **Resource Exhaustion** - ⚠️ Not currently mitigated (no limits)
9. **Data Exfiltration** - ⚠️ Partially mitigated (network access unrestricted)

### Security Boundaries

- fffloyd runs with user privileges only
- No elevated permissions required
- Isolated configuration per user
- No network services exposed

## Audit Log

### Security Reviews

- Initial review: [Date]
- Last review: [Date]
- Next scheduled: [Quarterly]

### Known Issues

#### Medium Risk

1. **Symlink Following**: Current path validation may follow symlinks pointing outside the contained directory
   - **Status**: Mitigation documented, implementation pending
   - **Tracking**: Issue #[TBD]

#### High Risk (if exploited)

2. **Unrestricted Command Execution**: Shell commands generated by AI are not sandboxed
   - **Status**: Mitigation documented, implementation pending
   - **Tracking**: Issue #[TBD]

3. **Unrestricted Network Access**: No domain allowlisting for network requests
   - **Status**: Mitigation documented, implementation pending
   - **Tracking**: Issue #[TBD]

#### Low Risk

4. **Resource Consumption**: No limits on CPU/memory usage
   - **Status**: Monitoring only, no hard limits
   - **Tracking**: Issue #[TBD]

## Security Contact

**Email**: security@fffloyd.dev
**Response Time**: Within 48 hours
**PGP Key**: Available at https://fffloyd.dev/security.asc
