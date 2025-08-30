import { readFile } from 'fs/promises';
import { existsSync } from 'fs';
import { join } from 'path';

export class ContextManager {
  constructor(maxTokens = 128000) {
    this.messages = [];
    this.maxTokens = maxTokens;
    this.currentTokens = 0;
    this.compressionThreshold = maxTokens * 0.8;
    this.agentsContext = null;
  }

  addMessage(role, content) {
    const message = { role, content, timestamp: Date.now() };
    this.messages.push(message);
    this.currentTokens += this.estimateTokens(content);

    if (this.currentTokens > this.compressionThreshold) {
      this.compress();
    }
  }

  estimateTokens(text) {
    // Rough estimation: ~4 characters per token
    return Math.ceil(text.length / 4);
  }

  compress() {
    if (this.messages.length <= 2) return;

    // Keep system message and most recent messages
    const systemMessage = this.messages.find((m) => m.role === 'system');
    const recentMessages = this.messages.slice(-10);

    // Summarize older messages
    const oldMessages = this.messages.slice(systemMessage ? 1 : 0, -10);

    if (oldMessages.length > 0) {
      const summary = this.summarizeMessages(oldMessages);
      this.messages = [
        ...(systemMessage ? [systemMessage] : []),
        {
          role: 'system',
          content: `Previous conversation summary: ${summary}`,
        },
        ...recentMessages,
      ];

      this.recalculateTokens();
    }
  }

  summarizeMessages(messages) {
    // Simple summary - in production, would use AI to summarize
    const topics = new Set();
    messages.forEach((m) => {
      if (m.content.length > 50) {
        topics.add(`${m.content.substring(0, 50)}...`);
      }
    });
    return `Discussed ${messages.length} topics including: ${[...topics].slice(0, 3).join(', ')}`;
  }

  recalculateTokens() {
    this.currentTokens = this.messages.reduce((sum, m) => sum + this.estimateTokens(m.content), 0);
  }

  getStats() {
    return {
      messageCount: this.messages.length,
      currentTokens: this.currentTokens,
      maxTokens: this.maxTokens,
      usage: Math.round((this.currentTokens / this.maxTokens) * 100),
    };
  }

  clear() {
    this.messages = [];
    this.currentTokens = 0;
  }

  export() {
    return JSON.stringify(this.messages, null, 2);
  }

  import(data) {
    try {
      const messages = JSON.parse(data);
      this.messages = messages;
      this.recalculateTokens();
      return true;
    } catch {
      return false;
    }
  }

  async loadAgentsContext() {
    const agentsPath = join(process.cwd(), 'AGENTS.md');

    try {
      if (existsSync(agentsPath)) {
        this.agentsContext = await readFile(agentsPath, 'utf8');
        return true;
      }
    } catch {
      // Failed to load AGENTS.md - silently ignore
    }

    this.agentsContext = null;
    return false;
  }

  getMessages() {
    const messages = [...this.messages];

    // Include AGENTS.md context as a system message if available
    if (this.agentsContext && messages.length > 0) {
      // Check if we already have the agents context in messages
      const hasAgentsContext = messages.some(
        (m) => m.role === 'system' && m.content.includes('AI Agent Context')
      );

      if (!hasAgentsContext) {
        // Insert after any existing system message or at the beginning
        const systemIndex = messages.findIndex((m) => m.role === 'system');
        const insertIndex = systemIndex >= 0 ? systemIndex + 1 : 0;

        messages.splice(insertIndex, 0, {
          role: 'system',
          content: `Project Context from AGENTS.md:\n\n${this.agentsContext}\n\nUse this context to understand the project structure and conventions when answering questions or writing code.`,
        });
      }
    }

    return messages;
  }
}
