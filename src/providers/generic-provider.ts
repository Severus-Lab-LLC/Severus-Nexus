import { BaseProvider } from '../core/base-provider';
import { ProviderConfig, ProviderCredentials, RequestConfig, APIResponse } from '../types';

/**
 * Generic HTTP client provider for any API
 * Most flexible option - no configuration needed
 */
export class GenericProvider extends BaseProvider {
  constructor(config: ProviderConfig, credentials: ProviderCredentials) {
    super(config, credentials);
  }

  /**
   * Make a request with full control
   */
  async call<T = any>(config: RequestConfig): Promise<APIResponse<T>> {
    return this.request<T>(config);
  }

  /**
   * Quick GET request
   */
  async callGet<T = any>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.get<T>(endpoint, params);
  }

  /**
   * Quick POST request
   */
  async callPost<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.post<T>(endpoint, body, params);
  }

  /**
   * Quick PUT request
   */
  async callPut<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.put<T>(endpoint, body, params);
  }

  /**
   * Quick PATCH request
   */
  async callPatch<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.patch<T>(endpoint, body, params);
  }

  /**
   * Quick DELETE request
   */
  async callDelete<T = any>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.delete<T>(endpoint, params);
  }
}
