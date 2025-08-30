export class ContextManager {
  constructor(maxTokens = 128000) {
    this.messages = [];
    this.maxTokens = maxTokens;
    this.currentTokens = 0;
    this.compressionThreshold = maxTokens * 0.8;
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

  getMessages() {
    return this.messages;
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
}
