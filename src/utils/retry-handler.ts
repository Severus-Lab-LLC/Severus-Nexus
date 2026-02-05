import { RetryConfig } from '../types';

/**
 * Retry utility with exponential backoff
 */
export class RetryHandler {
  private static readonly DEFAULT_RETRYABLE_STATUSES = [408, 429, 500, 502, 503, 504];

  constructor(private config: RetryConfig) {
    if (!config.retryableStatuses) {
      config.retryableStatuses = RetryHandler.DEFAULT_RETRYABLE_STATUSES;
    }
  }

  /**
   * Execute a function with retry logic
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    let lastError: any;
    let attempt = 0;

    while (attempt <= this.config.maxRetries) {
      try {
        return await fn();
      } catch (error: any) {
        lastError = error;
        attempt++;

        // Check if we should retry
        if (attempt > this.config.maxRetries) {
          break;
        }

        if (!this.shouldRetry(error)) {
          throw error;
        }

        // Calculate delay
        const delay = this.calculateDelay(attempt);
        console.log(`Retry attempt ${attempt}/${this.config.maxRetries} after ${delay}ms`);
        
        await this.sleep(delay);
      }
    }

    throw lastError;
  }

  /**
   * Determine if an error should be retried
   */
  private shouldRetry(error: any): boolean {
    // Check if it's a network error
    if (error.code === 'ECONNRESET' || error.code === 'ETIMEDOUT' || error.code === 'ENOTFOUND') {
      return true;
    }

    // Check HTTP status code
    if (error.response?.status) {
      return this.config.retryableStatuses!.includes(error.response.status);
    }

    return false;
  }

  /**
   * Calculate delay for retry with optional exponential backoff
   */
  private calculateDelay(attempt: number): number {
    if (this.config.exponentialBackoff) {
      // Exponential backoff: delay * 2^(attempt-1)
      return this.config.retryDelay * Math.pow(2, attempt - 1);
    }
    return this.config.retryDelay;
  }

  /**
   * Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Retry decorator function
 */
export function withRetry<T extends any[], R>(
  fn: (...args: T) => Promise<R>,
  config: RetryConfig
): (...args: T) => Promise<R> {
  const retryHandler = new RetryHandler(config);
  
  return async (...args: T): Promise<R> => {
    return retryHandler.execute(() => fn(...args));
  };
}
