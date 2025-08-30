/**
 * Error recovery and retry logic
 */
export class ErrorRecovery {
  constructor() {
    this.retryDelays = [1000, 2000, 5000, 10000]; // Exponential backoff
    this.maxRetries = 3;
  }

  /**
   * Execute a function with automatic retry on failure
   */
  async withRetry(fn, options = {}) {
    const maxRetries = options.maxRetries || this.maxRetries;
    const retryDelays = options.retryDelays || this.retryDelays;
    let lastError;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await fn();
      } catch (error) {
        lastError = error;
        
        // Check if error is retryable
        if (!this.isRetryable(error)) {
          throw error;
        }

        if (attempt < maxRetries) {
          const delay = retryDelays[Math.min(attempt, retryDelays.length - 1)];
          if (options.onRetry) {
            options.onRetry(attempt + 1, delay, error);
          }
          await this.sleep(delay);
        }
      }
    }

    throw lastError;
  }

  /**
   * Determine if an error is retryable
   */
  isRetryable(error) {
    const message = error.message || '';
    
    // Network errors
    if (message.includes('ECONNREFUSED') || 
        message.includes('ETIMEDOUT') ||
        message.includes('ENOTFOUND')) {
      return true;
    }

    // Rate limiting
    if (message.includes('429') || message.includes('rate limit')) {
      return true;
    }

    // Temporary server errors
    if (message.includes('502') || 
        message.includes('503') || 
        message.includes('504')) {
      return true;
    }

    return false;
  }

  /**
   * Handle API errors with appropriate recovery strategies
   */
  handleApiError(error, context = {}) {
    const message = error.message || '';
    
    if (message.includes('401') || message.includes('Invalid authentication')) {
      return {
        recoverable: false,
        action: 'UPDATE_API_KEY',
        message: 'Your API key appears to be invalid. Please update it with /config apikey',
      };
    }

    if (message.includes('402') || message.includes('insufficient credits')) {
      return {
        recoverable: false,
        action: 'ADD_CREDITS',
        message: 'Insufficient OpenRouter credits. Please add credits at https://openrouter.ai/credits',
      };
    }

    if (message.includes('429') || message.includes('rate limit')) {
      return {
        recoverable: true,
        action: 'RETRY_WITH_DELAY',
        message: 'Rate limit reached. Retrying with delay...',
        delay: 5000,
      };
    }

    if (message.includes('model') && message.includes('not found')) {
      return {
        recoverable: true,
        action: 'SWITCH_MODEL',
        message: 'Model not available. Try switching with /model',
        fallbackModel: 'openai/gpt-3.5-turbo',
      };
    }

    return {
      recoverable: false,
      action: 'GENERIC_ERROR',
      message: `Error: ${message}`,
    };
  }

  /**
   * Gracefully degrade functionality when features fail
   */
  async gracefulDegrade(primaryFn, fallbackFn, context = {}) {
    try {
      return await primaryFn();
    } catch (error) {
      if (context.onDegrade) {
        context.onDegrade(error);
      }
      return await fallbackFn();
    }
  }

  /**
   * Create a circuit breaker for frequently failing operations
   */
  createCircuitBreaker(fn, options = {}) {
    const threshold = options.threshold || 5;
    const resetTime = options.resetTime || 60000; // 1 minute
    
    let failures = 0;
    let lastFailTime = 0;
    let isOpen = false;

    return async (...args) => {
      // Check if circuit should be reset
      if (isOpen && Date.now() - lastFailTime > resetTime) {
        isOpen = false;
        failures = 0;
      }

      // If circuit is open, fail fast
      if (isOpen) {
        throw new Error('Circuit breaker is open - service unavailable');
      }

      try {
        const result = await fn(...args);
        failures = 0; // Reset on success
        return result;
      } catch (error) {
        failures++;
        lastFailTime = Date.now();
        
        if (failures >= threshold) {
          isOpen = true;
        }
        
        throw error;
      }
    };
  }

  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}