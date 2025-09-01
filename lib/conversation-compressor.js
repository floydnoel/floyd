/**
 * Conversation compression to stay within token limits
 * Zero-dependency implementation
 */

export class ConversationCompressor {
  constructor() {
    this.maxSummaryLength = 500; // Target length for summaries
  }

  /**
   * Compress a conversation by summarizing older messages
   */
  async compress(messages, options = {}) {
    const keepRecent = options.keepRecent || 4; // Keep last N messages
    // const targetRatio = options.targetRatio || 0.3; // Compress to 30% of original

    if (messages.length <= keepRecent) {
      return messages; // Nothing to compress
    }

    // Split messages into old (to compress) and recent (to keep)
    const oldMessages = messages.slice(0, -keepRecent);
    const recentMessages = messages.slice(-keepRecent);

    // Group old messages into chunks for summarization
    const chunks = this.createChunks(oldMessages, 10); // 10 messages per chunk
    const summaries = [];

    for (const chunk of chunks) {
      const summary = this.summarizeChunk(chunk);
      if (summary) {
        summaries.push({
          role: 'system',
          content: `[Summary of ${chunk.length} messages]: ${summary}`,
        });
      }
    }

    // Combine summaries with recent messages
    return [...summaries, ...recentMessages];
  }

  /**
   * Create chunks of messages for summarization
   */
  createChunks(messages, chunkSize) {
    const chunks = [];
    for (let i = 0; i < messages.length; i += chunkSize) {
      chunks.push(messages.slice(i, i + chunkSize));
    }
    return chunks;
  }

  /**
   * Summarize a chunk of messages
   */
  summarizeChunk(messages) {
    if (!messages || messages.length === 0) return null;

    const topics = new Set();
    const actions = [];
    const questions = [];
    const codeBlocks = [];

    for (const msg of messages) {
      const content = msg.content || '';

      // Extract topics (simple keyword extraction)
      const words = content.toLowerCase().split(/\s+/);
      const keywords = words.filter((w) => w.length > 5 && !this.isCommonWord(w)).slice(0, 3);
      keywords.forEach((k) => topics.add(k));

      // Extract questions
      if (content.includes('?')) {
        const questionMatch = content.match(/[^.!?]*\?/);
        if (questionMatch) {
          questions.push(questionMatch[0].trim());
        }
      }

      // Extract code blocks
      const codeMatch = content.match(/```[\s\S]*?```/);
      if (codeMatch) {
        codeBlocks.push('code example');
      }

      // Extract actions (verbs at start of sentences)
      const actionWords = ['created', 'fixed', 'added', 'removed', 'updated', 'implemented'];
      for (const action of actionWords) {
        if (content.toLowerCase().includes(action)) {
          actions.push(action);
          break;
        }
      }
    }

    // Build summary
    const parts = [];

    if (topics.size > 0) {
      parts.push(`Discussed: ${Array.from(topics).slice(0, 5).join(', ')}`);
    }

    if (questions.length > 0) {
      parts.push(`Questions about: ${questions[0].substring(0, 50)}`);
    }

    if (actions.length > 0) {
      parts.push(`Actions: ${actions.slice(0, 3).join(', ')}`);
    }

    if (codeBlocks.length > 0) {
      parts.push(`Included ${codeBlocks.length} code examples`);
    }

    return parts.join('. ');
  }

  /**
   * Check if a word is common (should be filtered out)
   */
  isCommonWord(word) {
    const common = new Set([
      'the',
      'and',
      'for',
      'that',
      'this',
      'with',
      'from',
      'have',
      'will',
      'what',
      'when',
      'where',
      'which',
      'while',
      'about',
      'after',
      'before',
      'should',
      'could',
      'would',
      'there',
      'their',
      'these',
      'those',
      'then',
    ]);
    return common.has(word);
  }

  /**
   * Estimate token count (rough approximation)
   */
  estimateTokens(messages) {
    let totalChars = 0;
    for (const msg of messages) {
      totalChars += (msg.content || '').length;
    }
    // Rough estimate: 1 token ≈ 4 characters
    return Math.ceil(totalChars / 4);
  }

  /**
   * Get compression statistics
   */
  getCompressionStats(original, compressed) {
    const originalTokens = this.estimateTokens(original);
    const compressedTokens = this.estimateTokens(compressed);
    const ratio = compressedTokens / originalTokens;
    const saved = originalTokens - compressedTokens;

    return {
      originalTokens,
      compressedTokens,
      ratio: `${(ratio * 100).toFixed(1)}%`,
      tokensSaved: saved,
      messagesReduced: original.length - compressed.length,
    };
  }
}
