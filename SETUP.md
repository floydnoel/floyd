# fffloyd CLI - Setup & Authentication Flow

## First-Time Setup Flow

### 1. Initial Launch Detection

When fffloyd is launched for the first time, it checks for existing configuration:

```javascript
// lib/config.js
import { homedir } from 'os';
import { join } from 'path';
import { readFile, writeFile, mkdir } from 'fs/promises';

export class Config {
  static configPath = join(homedir(), '.fffloyd', 'config.json');

  static async exists() {
    try {
      await readFile(this.configPath);
      return true;
    } catch {
      return false;
    }
  }
}
```

### 2. Welcome & Onboarding Flow

```
$ f

Welcome to fffloyd! 🚀
Your AI-powered coding assistant.

I notice this is your first time using fffloyd.
Let's get you set up in under a minute.

Press Enter to continue or Ctrl-C to exit...
```

### 3. API Key Setup

```
═══════════════════════════════════════════════════════════════

To use fffloyd, you'll need an OpenRouter API key.
This gives you access to 100+ AI models including:
• Claude 3.5 Sonnet
• GPT-4 Turbo
• Gemini Pro 1.5
• Llama 3.1
• And many more...

═══════════════════════════════════════════════════════════════

Do you have an OpenRouter API key? (y/n): n

No problem! Here's how to get one:

1. Open your browser to: https://openrouter.ai/keys
2. Sign in with Google, GitHub, or email
3. Create a new API key
4. Copy the key (starts with 'sk-or-...')

I'll wait here. Press Enter when you have your key...

> Paste your OpenRouter API key: sk-or-v1-********************************

✓ API key validated and saved securely
```

### 4. Model Selection

```
Let's choose your default AI model.
You can change this anytime with /model.

Popular choices:
1. claude-3.5-sonnet    - Best overall, fast ($3/1M tokens)
2. gpt-4-turbo          - Powerful, reliable ($10/1M tokens)
3. claude-3-opus        - Most capable ($15/1M tokens)
4. llama-3.1-70b        - Open source, good ($0.70/1M tokens)
5. gemini-pro-1.5       - Long context ($3.50/1M tokens)

Enter choice (1-5) or model name [1]: 1

✓ Default model set to: claude-3.5-sonnet
```

### 5. Optional Settings

```
Almost done! Just a few optional settings:

Enable cost warnings? (warns when session exceeds $1) [Y/n]: y
Show token count after each response? [y/N]: n
Theme (dark/light/auto) [auto]: dark

✓ Settings saved
```

### 6. Setup Complete

```
═══════════════════════════════════════════════════════════════

✓ fffloyd is ready to use!

Quick tips:
• Just type naturally: "create a React component for user login"
• Use /help to see available commands
• Use /context to monitor memory usage
• Use /model to switch between AI models

Let's start coding! What would you like to build?

>
```

## Subsequent Launches

### Normal Startup (Configured)

```
$ fffloyd

fffloyd v1.0.0 | claude-3.5-sonnet | Session #42

>
```

### Quick Model Switch on Launch

```
$ fffloyd --model gpt-4-turbo

fffloyd v1.0.0 | gpt-4-turbo | Session #43

>
```

## Configuration Management

### Config File Structure

Location: `~/.fffloyd/config.json`

```json
{
  "version": "1.0.0",
  "apiKey": "sk-or-v1-********************************",
  "defaultModel": "anthropic/claude-3.5-sonnet",
  "theme": "dark",
  "settings": {
    "costWarnings": true,
    "costWarningThreshold": 1.0,
    "showTokenCount": false,
    "streamResponse": true,
    "saveHistory": true,
    "historyLimit": 10000
  },
  "stats": {
    "totalTokens": 0,
    "totalCost": 0,
    "sessionsCount": 0,
    "lastUsed": "2024-08-30T10:00:00Z"
  }
}
```

### Secure Storage

```javascript
// lib/secure-config.js
import { chmod } from 'fs/promises';
import crypto from 'crypto';

export class SecureConfig {
  static async save(config) {
    const configPath = join(homedir(), '.fffloyd', 'config.json');

    // Ensure directory exists with proper permissions
    await mkdir(dirname(configPath), { recursive: true, mode: 0o700 });

    // Mask API key in saved file
    const masked = {
      ...config,
      apiKey: this.maskApiKey(config.apiKey),
    };

    // Write with restricted permissions
    await writeFile(configPath, JSON.stringify(masked, null, 2));
    await chmod(configPath, 0o600); // Read/write for owner only
  }

  static maskApiKey(key) {
    // Store encrypted or use system keychain
    if (process.platform === 'darwin') {
      // Use macOS Keychain
      return this.saveToKeychain(key);
    } else {
      // Simple masking (consider using system keyring)
      return key.slice(0, 10) + '********************************';
    }
  }
}
```

## Reconfiguration Commands

### Update API Key

```
> /config apikey

Current API key: sk-or-v1-abc...***
Enter new API key (or Enter to keep current): sk-or-v1-xyz...

✓ API key updated
```

### Reset Configuration

```
> /config --reset

This will delete all fffloyd settings and data.
Are you sure? (y/N): y

✓ Configuration reset. Run 'fffloyd' to set up again.
```

### Export/Import Configuration

```
> /config --export

✓ Configuration exported to: fffloyd-config-2024-08-30.json
  (API key excluded for security)

> /config --import fffloyd-config.json

✓ Configuration imported
  Note: API key must be set separately with /config apikey
```

## Environment Variable Override

For CI/CD or automated environments:

```bash
# Override API key
export FFFLOYD_API_KEY="sk-or-v1-..."

# Override model
export FFFLOYD_MODEL="gpt-4-turbo"

# Override config path
export FFFLOYD_CONFIG_PATH="/custom/path/config.json"

# Run with overrides
f
```

## Error Handling

### Invalid API Key

```
> "create a function"

⚠️ API Error: Invalid authentication
Your API key may be invalid or expired.

Run '/config apikey' to update your API key.
Or visit https://openrouter.ai/keys to check your key.
```

### Rate Limiting

```
> "write a complex algorithm"

⚠️ Rate limit reached for claude-3.5-sonnet
Automatically switching to gpt-3.5-turbo...

(Use /model to manually select a different model)
```

### No Credits

```
> "generate code"

⚠️ Insufficient credits on OpenRouter
Please add credits at: https://openrouter.ai/credits

Current balance: $0.00
Estimated cost for this request: $0.02
```

## Security Best Practices

1. **Never commit config files** - `.fffloyd/` is automatically added to .gitignore
2. **Use environment variables** in CI/CD pipelines
3. **Rotate API keys** regularly
4. **Monitor usage** with `/cost` command
5. **Set spending limits** on OpenRouter dashboard

## Quick Setup Script

For automated deployment:

```bash
#!/bin/bash
# setup-fffloyd.sh

# Install fffloyd
npm install -g fffloyd

# Create config directory
mkdir -p ~/.fffloyd

# Create config from environment
cat > ~/.fffloyd/config.json << EOF
{
  "apiKey": "${FFFLOYD_API_KEY}",
  "defaultModel": "${FFFLOYD_MODEL:-anthropic/claude-3.5-sonnet}",
  "theme": "${FFFLOYD_THEME:-auto}"
}
EOF

# Set proper permissions
chmod 700 ~/.fffloyd
chmod 600 ~/.fffloyd/config.json

echo "✓ fffloyd configured successfully"
```

## Troubleshooting

### Can't Find Config

```
> fffloyd --doctor

Checking fffloyd configuration...
❌ No configuration found at: ~/.fffloyd/config.json

Run 'fffloyd' to start setup wizard.
```

### Permission Issues

```
> fffloyd

⚠️ Cannot read configuration (Permission denied)

Fix with:
chmod 600 ~/.fffloyd/config.json
```

### API Connection Issues

```
> fffloyd --test-connection

Testing OpenRouter API connection...
❌ Connection failed: ETIMEDOUT

Possible issues:
• Check internet connection
• Verify proxy settings
• Try: curl https://openrouter.ai/api/v1/models
```
