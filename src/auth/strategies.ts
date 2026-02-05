import axios, { AxiosRequestConfig } from 'axios';
import { AuthStrategy } from './base-strategy';
import {
  ApiKeyAuthConfig,
  BearerAuthConfig,
  BasicAuthConfig,
  OAuth2AuthConfig,
  AuthConfig,
} from '../types';

/**
 * No authentication strategy
 */
export class NoAuthStrategy extends AuthStrategy {
  async apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    return requestConfig;
  }

  validate(): boolean {
    return true;
  }
}

/**
 * API Key authentication strategy
 */
export class ApiKeyAuthStrategy extends AuthStrategy {
  protected declare config: ApiKeyAuthConfig;

  constructor(config: ApiKeyAuthConfig) {
    super(config);
  }

  async apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    if (this.config.location === 'header') {
      requestConfig.headers = {
        ...requestConfig.headers,
        [this.config.key]: this.config.value,
      };
    } else if (this.config.location === 'query') {
      requestConfig.params = {
        ...requestConfig.params,
        [this.config.key]: this.config.value,
      };
    }
    return requestConfig;
  }

  validate(): boolean {
    return !!(this.config.key && this.config.value);
  }
}

/**
 * Bearer token authentication strategy
 */
export class BearerAuthStrategy extends AuthStrategy {
  protected declare config: BearerAuthConfig;

  constructor(config: BearerAuthConfig) {
    super(config);
  }

  async apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    requestConfig.headers = {
      ...requestConfig.headers,
      Authorization: `Bearer ${this.config.token}`,
    };
    return requestConfig;
  }

  validate(): boolean {
    return !!this.config.token;
  }
}

/**
 * Basic authentication strategy
 */
export class BasicAuthStrategy extends AuthStrategy {
  protected declare config: BasicAuthConfig;

  constructor(config: BasicAuthConfig) {
    super(config);
  }

  async apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    const credentials = Buffer.from(
      `${this.config.username}:${this.config.password}`
    ).toString('base64');

    requestConfig.headers = {
      ...requestConfig.headers,
      Authorization: `Basic ${credentials}`,
    };
    return requestConfig;
  }

  validate(): boolean {
    return !!(this.config.username && this.config.password);
  }
}

/**
 * OAuth2 authentication strategy with token refresh
 */
export class OAuth2AuthStrategy extends AuthStrategy {
  protected declare config: OAuth2AuthConfig;

  constructor(config: OAuth2AuthConfig) {
    super(config);
  }

  async apply(requestConfig: AxiosRequestConfig): Promise<AxiosRequestConfig> {
    // Check if token needs refresh
    if (this.needsRefresh()) {
      await this.refresh();
    }

    requestConfig.headers = {
      ...requestConfig.headers,
      Authorization: `Bearer ${this.config.accessToken}`,
    };
    return requestConfig;
  }

  validate(): boolean {
    return !!this.config.accessToken;
  }

  needsRefresh(): boolean {
    if (!this.config.expiresAt) {
      return false;
    }
    // Refresh 5 minutes before expiration
    return Date.now() >= this.config.expiresAt - 5 * 60 * 1000;
  }

  async refresh(): Promise<void> {
    if (!this.config.refreshToken || !this.config.tokenUrl) {
      throw new Error('OAuth2 refresh not configured');
    }

    try {
      const response = await axios.post(this.config.tokenUrl, {
        grant_type: 'refresh_token',
        refresh_token: this.config.refreshToken,
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      });

      this.config.accessToken = response.data.access_token;
      if (response.data.refresh_token) {
        this.config.refreshToken = response.data.refresh_token;
      }
      if (response.data.expires_in) {
        this.config.expiresAt = Date.now() + response.data.expires_in * 1000;
      }
    } catch (error) {
      throw new Error(`Failed to refresh OAuth2 token: ${error}`);
    }
  }
}

/**
 * Factory to create authentication strategies
 */
export class AuthStrategyFactory {
  static create(config: AuthConfig): AuthStrategy {
    switch (config.type) {
      case 'none':
        return new NoAuthStrategy(config);
      case 'api_key':
        return new ApiKeyAuthStrategy(config as ApiKeyAuthConfig);
      case 'bearer':
        return new BearerAuthStrategy(config as BearerAuthConfig);
      case 'basic':
        return new BasicAuthStrategy(config as BasicAuthConfig);
      case 'oauth2':
        return new OAuth2AuthStrategy(config as OAuth2AuthConfig);
      default:
        throw new Error(`Unsupported auth type: ${config.type}`);
    }
  }
}
