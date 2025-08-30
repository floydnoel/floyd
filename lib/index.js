export { fffloydApp } from './app.js';
export { Config } from './config.js';
export { AIHandler } from './ai-handler.js';
export { Terminal } from './terminal.js';
export { ContextManager } from './context-manager.js';
export { FileHandler } from './file-handler.js';
export { CommandHandler } from './command-handler.js';
export { SetupWizard } from './setup-wizard.js';

// Main entry point
export async function main() {
  const { fffloydApp } = await import('./app.js');
  const app = new fffloydApp();

  // Handle graceful shutdown
  process.on('SIGINT', async () => {
    await app.shutdown();
    process.exit(0);
  });

  process.on('SIGTERM', async () => {
    await app.shutdown();
    process.exit(0);
  });

  // Start the application
  try {
    await app.initialize();
  } catch (error) {
    console.error('Failed to initialize fffloyd:', error.message);
    process.exit(1);
  }
}
