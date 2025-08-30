#!/usr/bin/env node

// Start performance tracking immediately
const startTime = process.hrtime.bigint();

// Parse command line arguments first (before imports for faster response)
const args = process.argv.slice(2);

// Handle version flag
if (args.includes('--version') || args.includes('-v')) {
  const pkg = JSON.parse(
    await import('fs').then((fs) =>
      fs.promises.readFile(new URL('../package.json', import.meta.url), 'utf8')
    )
  );
  console.log(pkg.version);
  process.exit(0);
}

// Handle help flag
if (args.includes('--help') || args.includes('-h')) {
  console.log(`
fffloyd - AI-powered coding assistant CLI

Usage:
  fffloyd [options]
  f [options]         (shorthand)

Options:
  -v, --version      Show version
  -h, --help         Show this help message
  --model <name>     Start with specific model
  --no-stream        Disable response streaming

Commands (in app):
  /help              Show available commands
  /model <name>      Switch AI model
  /context           Show context usage
  /cost              Show session cost
  /undo              Undo last file operation
  /exit              Exit fffloyd

Examples:
  fffloyd            Start fffloyd with default settings
  floyd --model gpt-4-turbo   Start with GPT-4 Turbo

Documentation:
  https://github.com/floydnoel/floyd
`);
  process.exit(0);
}

// Check Node.js version
const nodeVersion = process.versions.node.split('.').map(Number);
if (nodeVersion[0] < 22) {
  console.error(`Error: fffloyd requires Node.js 22.0.0 or higher.`);
  console.error(`Current version: ${process.version}`);
  console.error(`\nPlease upgrade Node.js: https://nodejs.org`);
  process.exit(1);
}

// Lazy load and start the application
import('../lib/index.js')
  .then(({ main }) => {
    // Pass startup time to main
    global.__STARTUP_TIME = startTime;
    return main();
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
