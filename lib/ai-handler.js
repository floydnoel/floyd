import { ErrorRecovery } from './error-recovery.js';
import { ResponseCache } from './response-cache.js';
import { SYSTEM_PROMPT } from './system-prompt.js';
import { ModelMetrics } from './model-metrics.js';

export class AIHandler {
  constructor(config) {
    this.apiKey = config.apiKey;
    this.baseUrl = 'https://openrouter.ai/api/v1';
    this.model = config.defaultModel || 'anthropic/claude-3.5-sonnet';
    this.modelFallbacks = config.modelFallbacks || [
      'deepseek/deepseek-chat-v3.1:free',
      'openai/gpt-oss-120b:free',
      'qwen/qwen3-30b-a3b:free',
      'openai/gpt-4o-mini',
      'anthropic/claude-3-haiku',
      'google/gemini-flash-1.5',
    ];
    this.settings = config.settings || {};
    this.errorRecovery = new ErrorRecovery();
    this.cache = new ResponseCache({
      enabled: config.settings?.enableCache !== false,
    });
    this.cache.init().catch(() => {}); // Initialize cache async
    this.metrics = new ModelMetrics();
    this.metrics.load().catch(() => {}); // Load metrics async
    this.failedModels = new Set(); // Track models that failed with 429
    this.fallbackAttempt = 0;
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

    // Try the requested model and fallbacks if needed
    const requestedModel = options.model || this.model;
    const modelsToTry = [requestedModel, ...this.modelFallbacks.filter(m => m !== requestedModel)];
    
    let lastError = null;
    let successfulModel = null;

    for (const modelToUse of modelsToTry) {
      // Skip models that have already failed with 429
      if (this.failedModels.has(modelToUse)) continue;

      // Start metrics tracking
      const tracker = this.metrics.startRequest(modelToUse);
      let retried = false;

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
            model: modelToUse,
            messages: messagesWithSystem,
            stream: true,
            temperature: options.temperature || 0.7,
            max_tokens: options.maxTokens || 4096,
          }),
        });

        if (!response.ok) {
          const error = await response.text();
          const errorObj = new Error(`API Error: ${response.status} - ${error}`);
          errorObj.status = response.status;
          errorObj.model = modelToUse;
          throw errorObj;
        }

        return response;
      };

      try {
        // Use retry logic for the initial request
        const response = await this.errorRecovery.withRetry(makeRequest, {
          maxRetries: modelToUse === requestedModel ? 2 : 1, // Fewer retries for fallbacks
          onRetry: (attempt, delay) => {
            retried = true;
            if (options.onRetry) {
              options.onRetry(attempt, delay);
            }
          },
        });

        successfulModel = modelToUse;
        
        // Notify if using a fallback model
        if (modelToUse !== requestedModel && options.onModelSwitch) {
          options.onModelSwitch(requestedModel, modelToUse);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        let totalUsage = null;
        let totalCost = 0;

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() || '';

          for (const line of lines) {
            if (line.startsWith('data: ')) {
              const data = line.slice(6);
              if (data === '[DONE]') {
                // End metrics tracking
                this.metrics.endRequest(tracker, totalUsage, totalCost, true, retried);
                // Clear failed models on successful completion
                this.failedModels.clear();
                return;
              }

              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) {
                  // Track usage if available
                  if (parsed.usage) {
                    totalUsage = parsed.usage;
                    totalCost = this.calculateCost(parsed.usage, modelToUse);
                  }
                  yield {
                    type: 'content',
                    content,
                    usage: parsed.usage,
                    model: modelToUse,
                  };
                }
              } catch {
                // Ignore parse errors for incomplete chunks
              }
            }
          }
        }

        // End metrics tracking
        this.metrics.endRequest(tracker, totalUsage, totalCost, true, retried);
        // Clear failed models on successful completion
        this.failedModels.clear();
        return;

      } catch (error) {
        lastError = error;
        
        // Mark this model as failed for rate limits, auth issues, or payment issues
        const shouldTryFallback = error.status === 429 || 
                                  error.status === 402 || 
                                  error.status === 401 ||
                                  error.status === 403 ||
                                  error.status === 503 || // Service unavailable
                                  error.status === 500;    // Internal server error
        
        if (shouldTryFallback) {
          this.failedModels.add(modelToUse);
          
          // Check if there are more models to try
          const remainingModels = modelsToTry.filter(m => !this.failedModels.has(m));
          const isLastModel = modelToUse === modelsToTry[modelsToTry.length - 1];
          
          if (remainingModels.length === 0 || isLastModel) {
            // No more models to try
            throw error;
          }
          
          // Find the next model to try
          const nextModelIndex = modelsToTry.indexOf(modelToUse) + 1;
          const nextModel = modelsToTry[nextModelIndex];
          
          if (nextModel && !this.failedModels.has(nextModel)) {
            // Notify about the fallback
            if (options.onModelFallback) {
              const reason = error.status === 429 ? 'rate-limited' : 
                           error.status === 402 ? 'requires payment' :
                           error.status === 401 ? 'unauthorized' :
                           error.status === 403 ? 'forbidden' :
                           'unavailable';
              
              // If the default model failed, mark for swap offer
              const isDefaultFailed = modelToUse === requestedModel && modelToUse === this.model;
              
              options.onModelFallback(modelToUse, nextModel, reason, isDefaultFailed);
            }
            // Continue to the next iteration of the loop
          } else {
            // No valid next model
            throw error;
          }
        } else {
          // For other errors (like network errors), throw immediately
          throw error;
        }
      }
    }

    // If we get here, all models failed
    throw lastError || new Error('All models failed');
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
