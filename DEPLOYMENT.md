# Floyd CLI - Deployment & Distribution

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
  "name": "floyd",
  "version": "1.0.0",
  "description": "AI-powered coding assistant CLI",
  "bin": {
    "floyd": "./bin/floyd",
    "f": "./bin/floyd"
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
class Floyd < Formula
  desc "AI-powered coding assistant CLI"
  homepage "https://floyd.dev"
  url "https://registry.npmjs.org/floyd/-/floyd-1.0.0.tgz"
  sha256 "HASH_HERE"
  license "MIT"

  depends_on "node@24"

  def install
    system "npm", "install", *Language::Node.std_npm_install_args(libexec)
    bin.install_symlink Dir["#{libexec}/bin/*"]
  end

  test do
    system "#{bin}/floyd", "--version"
  end
end
```

#### Installation

```bash
brew tap floydnoel/floyd
brew install floyd
```

### 3. Direct Installation Script

#### One-Line Installer

```bash
curl -fsSL https://floyd.dev/install.sh | sh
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

# Install Floyd
echo "Installing Floyd..."
npm install -g floyd

# Create config directory
mkdir -p ~/.floyd
chmod 700 ~/.floyd

echo "✅ Floyd installed successfully!"
echo "Run 'floyd' to get started"
```

### 4. Docker Image (Optional)

```dockerfile
FROM node:24-alpine

RUN npm install -g floyd

WORKDIR /workspace

ENTRYPOINT ["floyd"]
```

Usage:

```bash
docker run -it -v $(pwd):/workspace floydcli/floyd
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
      const response = await fetch('https://registry.npmjs.org/floyd/latest');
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
    console.log(`   Run 'npm update -g floyd' to update\n`);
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
  "homepage": "https://floyd.dev",
  "license": "MIT",
  "depends": "nodejs",
  "url": "https://registry.npmjs.org/floyd/-/floyd-1.0.0.tgz",
  "hash": "sha256:HASH_HERE",
  "installer": {
    "script": "npm install -g floyd"
  }
}
```

### Linux Package Managers

#### Snap Package

```yaml
name: floyd
version: '1.0.0'
summary: AI-powered coding assistant CLI
description: |
  Floyd helps you write code through natural language

base: core22
confinement: classic

parts:
  floyd:
    plugin: npm
    source: .
    npm-node-version: '24'
```

#### AUR (Arch Linux)

```bash
# PKGBUILD
pkgname=floyd
pkgver=1.0.0
pkgrel=1
pkgdesc="AI-powered coding assistant CLI"
arch=('any')
url="https://floyd.dev"
license=('MIT')
depends=('nodejs>=24')
source=("https://registry.npmjs.org/floyd/-/floyd-${pkgver}.tgz")

package() {
  npm install -g --prefix "${pkgdir}/usr" floyd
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
npm unpublish floyd@1.0.1

# Tag previous version as latest
npm dist-tag add floyd@1.0.0 latest

# Notify users
# Auto-update will pull correct version
```

### Canary Releases

```bash
# Publish canary version
npm publish --tag canary

# Users can test with
npm install -g floyd@canary
```

## Support Channels

### Installation Issues

- GitHub Issues
- Discord community
- Stack Overflow tag: `floyd-cli`

### Quick Fixes

```bash
# Clean install
npm uninstall -g floyd
npm cache clean --force
npm install -g floyd

# Permission issues
sudo npm install -g floyd --unsafe-perm

# Behind proxy
npm config set proxy http://proxy:8080
npm install -g floyd
```
