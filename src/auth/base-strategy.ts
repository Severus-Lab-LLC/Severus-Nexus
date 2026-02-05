import { AuthConfig } from '../types';
import { AxiosRequestConfig } from 'axios';

/**
 * Base authentication strategy
 */
export abstract class AuthStrategy {
  constructor(protected config: AuthConfig) {}

  /**
   * Apply authentication to request configuration
   */
  abstract apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig>;

  /**
   * Validate if authentication is properly configured
   */
  abstract validate(): boolean;

  /**
   * Refresh authentication if needed (e.g., OAuth2 token refresh)
   */
  async refresh(): Promise<void> {
    // Default implementation does nothing
  }

  /**
   * Check if authentication needs refresh
   */
  needsRefresh(): boolean {
    return false;
  }
}
