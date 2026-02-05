import { AxiosRequestConfig } from 'axios';

/**
 * HTTP methods supported by the gateway
 */
export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD' | 'OPTIONS';

/**
 * Authentication types supported
 */
export type AuthType = 'none' | 'api_key' | 'bearer' | 'basic' | 'oauth2' | 'custom';

/**
 * Base authentication configuration
 */
export interface AuthConfig {
  type: AuthType;
  [key: string]: any;
}

/**
 * API Key authentication configuration
 */
export interface ApiKeyAuthConfig extends AuthConfig {
  type: 'api_key';
  key: string;
  value: string;
  location: 'header' | 'query';
}

/**
 * Bearer token authentication configuration
 */
export interface BearerAuthConfig extends AuthConfig {
  type: 'bearer';
  token: string;
}

/**
 * Basic authentication configuration
 */
export interface BasicAuthConfig extends AuthConfig {
  type: 'basic';
  username: string;
  password: string;
}

/**
 * OAuth2 authentication configuration
 */
export interface OAuth2AuthConfig extends AuthConfig {
  type: 'oauth2';
  accessToken: string;
  refreshToken?: string;
  tokenUrl?: string;
  clientId?: string;
  clientSecret?: string;
  expiresAt?: number;
}

/**
 * Request configuration for API calls
 */
export interface RequestConfig {
  method: HttpMethod;
  endpoint: string;
  pathParams?: Record<string, string | number>;
  queryParams?: Record<string, any>;
  body?: any;
  headers?: Record<string, string>;
  timeout?: number;
}

/**
 * Response from API calls
 */
export interface APIResponse<T = any> {
  data: T;
  status: number;
  headers: Record<string, string>;
  raw?: any;
}

/**
 * Provider credentials
 */
export interface ProviderCredentials {
  [key: string]: any;
}

/**
 * Rate limit configuration
 */
export interface RateLimitConfig {
  maxRequests: number;
  windowMs: number;
}

/**
 * Retry configuration
 */
export interface RetryConfig {
  maxRetries: number;
  retryDelay: number;
  retryableStatuses?: number[];
  exponentialBackoff?: boolean;
}

/**
 * Provider configuration
 */
export interface ProviderConfig {
  name: string;
  baseUrl: string;
  auth: AuthConfig;
  rateLimit?: RateLimitConfig;
  retry?: RetryConfig;
  timeout?: number;
  headers?: Record<string, string>;
}

/**
 * Endpoint definition for config-driven providers
 */
export interface EndpointDefinition {
  method: HttpMethod;
  path: string;
  pathParams?: string[];
  queryParams?: string[];
  bodyParams?: string[];
  headers?: Record<string, string>;
  description?: string;
  requiresAuth?: boolean;
}

/**
 * API definition for config-driven providers
 */
export interface APIDefinition extends ProviderConfig {
  endpoints: Record<string, EndpointDefinition>;
  version?: string;
}

/**
 * OpenAPI specification types (simplified)
 */
export interface OpenAPISpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  servers: Array<{
    url: string;
    description?: string;
  }>;
  paths: Record<string, Record<string, OpenAPIOperation>>;
  components?: {
    securitySchemes?: Record<string, any>;
  };
}

export interface OpenAPIOperation {
  operationId?: string;
  summary?: string;
  description?: string;
  parameters?: Array<{
    name: string;
    in: 'path' | 'query' | 'header' | 'cookie';
    required?: boolean;
    schema?: any;
  }>;
  requestBody?: {
    required?: boolean;
    content?: Record<string, any>;
  };
  responses?: Record<string, any>;
  security?: Array<Record<string, string[]>>;
}

/**
 * Credential storage interface
 */
export interface ICredentialStore {
  get(serviceName: string): Promise<ProviderCredentials | null>;
  set(serviceName: string, credentials: ProviderCredentials): Promise<void>;
  delete(serviceName: string): Promise<void>;
  has(serviceName: string): Promise<boolean>;
  list(): Promise<string[]>;
}

/**
 * Base provider interface
 */
export interface IProvider {
  readonly name: string;
  authenticate(): Promise<boolean>;
  request<T = any>(config: RequestConfig): Promise<APIResponse<T>>;
  isAuthenticated(): boolean;
}

/**
 * Provider factory interface
 */
export interface IProviderFactory {
  create(config: ProviderConfig, credentials: ProviderCredentials): IProvider;
  supports(type: string): boolean;
}
