#!/usr/bin/env node

/**
 * fffloyd CLI Launcher
 *
 * This file determines whether to run the animation or the actual CLI.
 * Run with --animation flag to see the animated logo.
 */

const args = process.argv.slice(2);

if (args.includes('--animation')) {
  // Run the animation
  import('./index-animation.js');
} else {
  // Run the actual fffloyd CLI
  import('./bin/fffloyd.js');
}
