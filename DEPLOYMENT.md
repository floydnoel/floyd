# fffloyd CLI - Deployment & Distribution

## Release Strategy

### Version Management

- **Semantic Versioning**: MAJOR.MINOR.PATCH
- **Release Cycle**: Bi-weekly for minor, monthly for major
- **Hotfixes**: As needed for critical issues

## Distribution Channels

### 1. npm Registry (Primary)

#### Publishing Workflow

```bash
# Prepare release
npm version patch|minor|major
npm run test
npm run build

# Publish
npm publish

# Tag release
git tag v$(node -p "require('./package.json').version")
git push origin main --tags
```

#### package.json Configuration

```json
{
  "name": "fffloyd",
  "version": "1.0.0",
  "description": "AI-powered coding assistant CLI",
  "bin": {
    "fffloyd": "./bin/fffloyd",
    "f": "./bin/fffloyd"
  },
  "files": ["bin/", "lib/", "README.md", "LICENSE"],
  "publishConfig": {
    "registry": "https://registry.npmjs.org/",
    "access": "public"
  }
}
```

### 2. Homebrew (macOS/Linux)

#### Formula Template

```ruby
class fffloyd < Formula
  desc "AI-powered coding assistant CLI"
  homepage "https://fffloyd.dev"
  url "https://registry.npmjs.org/fffloyd/-/fffloyd-1.0.0.tgz"
  sha256 "HASH_HERE"
  license "MIT"

  depends_on "node@24"

  def install
    system "npm", "install", *Language::Node.std_npm_install_args(libexec)
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    system "#{bin}/fffloyd", "--version"
  end
end
```

#### Installation

```bash
brew tap floydnoel/fffloyd
brew install fffloyd
```

### 3. Direct Installation Script

#### One-Line Installer

```bash
curl -fsSL https://fffloyd.dev/install.sh | sh
```

#### install.sh Script

```bash
#!/bin/sh
set -e

# Detect OS
OS="$(uname -s)"
ARCH="$(uname -m)"

# Check Node.js version
NODE_VERSION=$(node -v 2>/dev/null | cut -d'v' -f2)
REQUIRED_VERSION="24.0.0"

if [ -z "$NODE_VERSION" ]; then
  echo "❌ Node.js not found. Please install Node.js 24+"
  exit 1
fi

if [ "$(printf '%s\n' "$REQUIRED_VERSION" "$NODE_VERSION" | sort -V | head -n1)" != "$REQUIRED_VERSION" ]; then
  echo "❌ Node.js $REQUIRED_VERSION or higher required (found $NODE_VERSION)"
  exit 1
fi

# Install fffloyd
echo "Installing fffloyd..."
npm install -g fffloyd

# Create config directory
mkdir -p ~/.fffloyd
chmod 700 ~/.fffloyd

echo "✅ fffloyd installed successfully!"
echo "Run 'fffloyd' to get started"
```

### 4. Docker Image (Optional)

```dockerfile
FROM node:24-alpine

RUN npm install -g fffloyd

WORKDIR /workspace

ENTRYPOINT ["fffloyd"]
```

Usage:

```bash
docker run -it -v $(pwd):/workspace fffloyd/fffloyd
```

## Continuous Deployment

### GitHub Actions Workflow

```yaml
name: Release

on:
  push:
    tags:
      - 'v*'

jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3

      - uses: actions/setup-node@v3
        with:
          node-version: '24'
          registry-url: 'https://registry.npmjs.org'

      - name: Install dependencies
        run: npm ci

      - name: Run tests
        run: npm test

      - name: Publish to npm
        run: npm publish
        env:
          NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}

      - name: Create GitHub Release
        uses: actions/create-release@v1
        env:
          GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}
        with:
          tag_name: ${{ github.ref }}
          release_name: Release ${{ github.ref }}
          body: |
            See [CHANGELOG.md](CHANGELOG.md) for details
          draft: false
          prerelease: false

      - name: Update Homebrew Formula
        run: |
          # Update formula with new version and hash
          ./scripts/update-homebrew.sh ${{ github.ref }}
```

## Auto-Update Mechanism

### Version Check

```javascript
// lib/updater.js
export class Updater {
  async checkForUpdates() {
    try {
      const response = await fetch('https://registry.npmjs.org/fffloyd/latest');
      const data = await response.json();
      const latestVersion = data.version;
      const currentVersion = packageJson.version;

      if (semver.gt(latestVersion, currentVersion)) {
        return {
          available: true,
          current: currentVersion,
          latest: latestVersion,
        };
      }
    } catch {
      // Silently fail - don't interrupt user
    }
    return { available: false };
  }

  async notifyUser(update) {
    console.log(`\n📦 New version available: ${update.latest}`);
    console.log(`   Current version: ${update.current}`);
    console.log(`   Run 'npm update -g fffloyd' to update\n`);
  }
}
```

### Update Check Strategy

- Check on startup (max once per day)
- Store last check timestamp
- Never interrupt active work
- Respect user preference to disable

## Platform-Specific Packages

### Windows (via Scoop)

```json
{
  "version": "1.0.0",
  "description": "AI-powered coding assistant",
  "homepage": "https://fffloyd.dev",
  "license": "MIT",
  "depends": "nodejs",
  "url": "https://registry.npmjs.org/fffloyd/-/fffloyd-1.0.0.tgz",
  "hash": "sha256:HASH_HERE",
  "installer": {
    "script": "npm install -g fffloyd"
  }
}
```

### Linux Package Managers

#### Snap Package

```yaml
name: fffloyd
version: '1.0.0'
summary: AI-powered coding assistant CLI
description: |
  fffloyd helps you write code through natural language

base: core22
confinement: classic

parts:
  fffloyd:
    plugin: npm
    source: .
    npm-node-version: '24'
```

#### AUR (Arch Linux)

```bash
# PKGBUILD
pkgname=fffloyd
pkgver=1.0.0
pkgrel=1
pkgdesc="AI-powered coding assistant CLI"
arch=('any')
url="https://fffloyd.dev"
license=('MIT')
depends=('nodejs>=24')
source=("https://registry.npmjs.org/fffloyd/-/fffloyd-${pkgver}.tgz")

package() {
  npm install -g --prefix "${pkgdir}/usr" fffloyd
}
```

## Distribution Testing

### Pre-Release Checklist

- [ ] All tests passing
- [ ] Performance benchmarks met
- [ ] Security audit clean
- [ ] Documentation updated
- [ ] CHANGELOG.md updated
- [ ] Version bumped

### Platform Testing Matrix

| Platform | Node 24 | Installation | Basic Ops | Updates |
| -------- | ------- | ------------ | --------- | ------- |
| macOS    | ✅      | ✅           | ✅        | ✅      |
| Ubuntu   | ✅      | ✅           | ✅        | ✅      |
| Windows  | ✅      | ✅           | ✅        | ✅      |
| Alpine   | ✅      | ✅           | ✅        | ✅      |

## Telemetry & Analytics

### Opt-In Analytics

```javascript
// Only with user consent
const analytics = {
  event: 'command_executed',
  properties: {
    command: '/help', // Commands only, no content
    version: '1.0.0',
    os: 'darwin',
    node: '24.0.0',
  },
};
```

### Metrics to Track (Opt-In)

- Installation success rate
- Most used commands
- Error frequency (types only)
- Model preferences
- Session duration

### Privacy First

- No tracking by default
- No personal data
- No code content
- Clear opt-in during setup
- Easy opt-out anytime

## Rollback Strategy

### Emergency Rollback

```bash
# Unpublish broken version
npm unpublish fffloyd@1.0.1

# Tag previous version as latest
npm dist-tag add fffloyd@1.0.0 latest

# Notify users
# Auto-update will pull correct version
```

### Canary Releases

```bash
# Publish canary version
npm publish --tag canary

# Users can test with
npm install -g fffloyd@canary
```

## Support Channels

### Installation Issues

- GitHub Issues
- Discord community
- Stack Overflow tag: `fffloyd`

### Quick Fixes

```bash
# Clean install
npm uninstall -g fffloyd
npm cache clean --force
npm install -g fffloyd

# Permission issues
sudo npm install -g fffloyd --unsafe-perm

# Behind proxy
npm config set proxy http://proxy:8080
npm install -g fffloyd
```
