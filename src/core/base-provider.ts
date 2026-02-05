import axios, {
  AxiosInstance,
  AxiosRequestConfig,
  AxiosResponse,
  AxiosError,
  InternalAxiosRequestConfig,
} from 'axios';
import {
  IProvider,
  ProviderConfig,
  ProviderCredentials,
  RequestConfig,
  APIResponse,
  HttpMethod,
} from '../types';
import { AuthStrategy } from '../auth/base-strategy';
import { AuthStrategyFactory } from '../auth/strategies';
import { RateLimiter } from '../utils/rate-limiter';
import { RetryHandler } from '../utils/retry-handler';

/**
 * Base provider implementation with common functionality
 */
export abstract class BaseProvider implements IProvider {
  protected client: AxiosInstance;
  protected authStrategy: AuthStrategy;
  protected rateLimiter?: RateLimiter;
  protected retryHandler?: RetryHandler;
  protected _isAuthenticated: boolean = false;

  constructor(
    protected config: ProviderConfig,
    protected credentials: ProviderCredentials
  ) {
    // Create axios instance
    this.client = axios.create({
      baseURL: config.baseUrl,
      timeout: config.timeout || 30000,
      headers: config.headers || {},
    });

    // Setup authentication
    this.authStrategy = AuthStrategyFactory.create({
      ...config.auth,
      ...credentials,
    });

    // Setup rate limiting
    if (config.rateLimit) {
      this.rateLimiter = new RateLimiter(config.rateLimit);
    }

    // Setup retry logic
    if (config.retry) {
      this.retryHandler = new RetryHandler(config.retry);
    }

    // Add request interceptor for authentication
    this.client.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        const result = await this.authStrategy.apply(config as AxiosRequestConfig);
        return result as InternalAxiosRequestConfig;
      },
      (error: AxiosError) => Promise.reject(error)
    );

    // Add response interceptor for error handling
    this.client.interceptors.response.use(
      (response: AxiosResponse) => response,
      async (error: AxiosError) => {
        // Handle token refresh for OAuth2
        if (error.response?.status === 401 && this.authStrategy.needsRefresh()) {
          try {
            await this.authStrategy.refresh();
            // Retry the original request
            return this.client.request(error.config!);
          } catch (refreshError) {
            return Promise.reject(refreshError);
          }
        }
        return Promise.reject(error);
      }
    );
  }

  get name(): string {
    return this.config.name;
  }

  async authenticate(): Promise<boolean> {
    try {
      this._isAuthenticated = this.authStrategy.validate();
      return this._isAuthenticated;
    } catch (error) {
      this._isAuthenticated = false;
      throw new Error(`Authentication failed for ${this.name}: ${error}`);
    }
  }

  isAuthenticated(): boolean {
    return this._isAuthenticated;
  }

  async request<T = any>(requestConfig: RequestConfig): Promise<APIResponse<T>> {
    if (!this._isAuthenticated) {
      throw new Error(`Provider ${this.name} is not authenticated`);
    }

    // Apply rate limiting
    if (this.rateLimiter) {
      await this.rateLimiter.consume();
    }

    // Build axios config
    const axiosConfig = this.buildAxiosConfig(requestConfig);

    // Execute request with retry logic
    const executeRequest = async (): Promise<AxiosResponse<T>> => {
      return await this.client.request<T>(axiosConfig);
    };

    try {
      const response = this.retryHandler
        ? await this.retryHandler.execute(executeRequest)
        : await executeRequest();

      return {
        data: response.data,
        status: response.status,
        headers: response.headers as Record<string, string>,
        raw: response,
      };
    } catch (error: any) {
      throw this.handleError(error);
    }
  }

  protected buildAxiosConfig(requestConfig: RequestConfig): AxiosRequestConfig {
    let url = requestConfig.endpoint;

    // Replace path parameters
    if (requestConfig.pathParams) {
      Object.entries(requestConfig.pathParams).forEach(([key, value]) => {
        url = url.replace(`{${key}}`, String(value));
        url = url.replace(`:${key}`, String(value));
      });
    }

    return {
      method: requestConfig.method.toLowerCase() as any,
      url,
      params: requestConfig.queryParams,
      data: requestConfig.body,
      headers: requestConfig.headers,
      timeout: requestConfig.timeout || this.config.timeout,
    };
  }

  protected handleError(error: any): Error {
    if (error.response) {
      // Server responded with error status
      const message = error.response.data?.message || error.response.statusText;
      return new Error(
        `${this.name} API Error (${error.response.status}): ${message}`
      );
    } else if (error.request) {
      // Request made but no response
      return new Error(`${this.name} API Error: No response from server`);
    } else {
      // Error in request setup
      return new Error(`${this.name} API Error: ${error.message}`);
    }
  }

  /**
   * Convenience methods for common HTTP methods
   */
  protected async get<T = any>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.request<T>({
      method: 'GET',
      endpoint,
      queryParams: params,
    });
  }

  protected async post<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.request<T>({
      method: 'POST',
      endpoint,
      body,
      queryParams: params,
    });
  }

  protected async put<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.request<T>({
      method: 'PUT',
      endpoint,
      body,
      queryParams: params,
    });
  }

  protected async patch<T = any>(
    endpoint: string,
    body?: any,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.request<T>({
      method: 'PATCH',
      endpoint,
      body,
      queryParams: params,
    });
  }

  protected async delete<T = any>(
    endpoint: string,
    params?: Record<string, any>
  ): Promise<APIResponse<T>> {
    return this.request<T>({
      method: 'DELETE',
      endpoint,
      queryParams: params,
    });
  }
}
