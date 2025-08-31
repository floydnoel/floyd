import { ErrorRecovery } from './error-recovery.js';
import { ResponseCache } from './response-cache.js';
import { SYSTEM_PROMPT } from './system-prompt.js';

export class AIHandler {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = 'https://openrouter.ai/api/v1';
    this.model = config.defaultModel || 'anthropic/claude-3.5-sonnet';
    this.settings = config.settings || {};
    this.errorRecovery = new ErrorRecovery();
    this.cache = new ResponseCache({
      enabled: config.settings?.enableCache !== false,
    });
    this.cache.init().catch(() => {}); // Initialize cache async
  }

  async *streamCompletion(messages, options = {}) {
    // Add enhanced system prompt that emphasizes bash command usage
    const enhancedPrompt = `${SYSTEM_PROMPT}

CRITICAL REMINDER: You have DIRECT FILE ACCESS through bash commands in \`\`\`bash blocks:
- \`\`\`bash
  ls -la
  \`\`\` 
  This ACTUALLY lists files - you'll see real output!

- \`\`\`bash
  cat package.json
  \`\`\`
  This ACTUALLY reads the file - you'll see real contents!

- \`\`\`bash
  cat > newfile.js << 'EOF'
  // Your code here
  EOF
  \`\`\`
  This ACTUALLY creates the file!

Every bash block is AUTOMATICALLY EXECUTED. The output is REAL, not simulated.`;

    const messagesWithSystem = [{ role: 'system', content: enhancedPrompt }, ...messages];

    const makeRequest = async () => {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
          'HTTP-Referer': 'https://github.com/floydnoel/fffloyd',
          'X-Title': 'fffloyd CLI',
        },
        body: JSON.stringify({
          model: options.model || this.model,
          messages: messagesWithSystem,
          stream: true,
          temperature: options.temperature || 0.7,
          max_tokens: options.maxTokens || 4096,
        }),
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(`API Error: ${response.status} - ${error}`);
      }

      return response;
    };

    // Use retry logic for the initial request
    const response = await this.errorRecovery.withRetry(makeRequest, {
      maxRetries: 2,
      onRetry: (attempt, delay) => {
        if (options.onRetry) {
          options.onRetry(attempt, delay);
        }
      },
    });

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split('\n');
      buffer = lines.pop() || '';

      for (const line of lines) {
        if (line.startsWith('data: ')) {
          const data = line.slice(6);
          if (data === '[DONE]') return;

          try {
            const parsed = JSON.parse(data);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              yield {
                type: 'content',
                content,
                usage: parsed.usage,
              };
            }
          } catch {
            // Ignore parse errors for incomplete chunks
          }
        }
      }
    }
  }

  async complete(messages, options = {}) {
    // Check cache first
    const cached = await this.cache.get(messages, {
      model: options.model || this.model,
      temperature: options.temperature,
      maxTokens: options.maxTokens,
    });

    if (cached) {
      return {
        content: cached.response.content,
        usage: cached.response.usage,
        fromCache: true,
        cacheAge: cached.cacheAge,
      };
    }

    let fullResponse = '';
    let usage = null;

    for await (const chunk of this.streamCompletion(messages, options)) {
      if (chunk.type === 'content') {
        fullResponse += chunk.content;
        if (chunk.usage) usage = chunk.usage;
      }
    }

    const result = { content: fullResponse, usage };

    // Save to cache
    await this.cache.set(
      messages,
      {
        model: options.model || this.model,
        temperature: options.temperature,
        maxTokens: options.maxTokens,
      },
      result
    );

    return result;
  }

  async getModels() {
    const response = await fetch(`${this.baseUrl}/models`, {
      headers: {
        Authorization: `Bearer ${this.apiKey}`,
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch models: ${response.status}`);
    }

    const data = await response.json();
    return data.data.map((model) => ({
      id: model.id,
      name: model.name || model.id,
      contextLength: model.context_length,
      pricing: model.pricing,
    }));
  }

  calculateCost(usage, _model) {
    // OpenRouter provides pricing in the model data
    // This is a simplified calculation
    const inputCost = (usage.prompt_tokens / 1_000_000) * 3.0; // $3/1M tokens default
    const outputCost = (usage.completion_tokens / 1_000_000) * 15.0; // $15/1M tokens default
    return inputCost + outputCost;
  }
}
