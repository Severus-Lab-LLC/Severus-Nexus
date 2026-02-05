import * as fs from 'fs/promises';
import * as yaml from 'yaml';
import {
  IProvider,
  ICredentialStore,
  ProviderConfig,
  ProviderCredentials,
  APIDefinition,
  OpenAPISpec,
  AuthConfig,
} from '../types';
import { InMemoryCredentialStore } from './credential-store';
import { GenericProvider } from '../providers/generic-provider';
import { ConfigDrivenProvider } from '../providers/config-driven-provider';
import { OpenAPIProvider } from '../providers/openapi-provider';

/**
 * Severus Nexus - Main entry point
 * Supports OpenAPI, Config-driven, and Generic providers
 */
export class SeverusNexus{
  private providers: Map<string, IProvider> = new Map();
  private credentialStore: ICredentialStore;

  constructor(credentialStore?: ICredentialStore) {
    this.credentialStore = credentialStore || new InMemoryCredentialStore();
  }

  /**
   * Add a provider from OpenAPI specification URL
   */
  async addFromOpenAPIUrl(
    name: string,
    specUrl: string,
    credentials: ProviderCredentials,
    config?: Partial<ProviderConfig>
  ): Promise<OpenAPIProvider> {
    const providerConfig: ProviderConfig = {
      name,
      baseUrl: config?.baseUrl || '',
      auth: config?.auth || { type: 'none' },
      ...config,
    };

    const provider = new OpenAPIProvider(providerConfig, credentials);
    await provider.loadSpecFromUrl(specUrl);
    await provider.authenticate();

    this.providers.set(name, provider);
    await this.credentialStore.set(name, credentials);

    return provider;
  }

  /**
   * Add a provider from OpenAPI specification object
   */
  async addFromOpenAPISpec(
    name: string,
    spec: OpenAPISpec,
    credentials: ProviderCredentials,
    config?: Partial<ProviderConfig>
  ): Promise<OpenAPIProvider> {
    const providerConfig: ProviderConfig = {
      name,
      baseUrl: config?.baseUrl || spec.servers[0]?.url || '',
      auth: config?.auth || { type: 'none' },
      ...config,
    };

    const provider = new OpenAPIProvider(providerConfig, credentials, spec);
    await provider.authenticate();

    this.providers.set(name, provider);
    await this.credentialStore.set(name, credentials);

    return provider;
  }

  /**
   * Add a provider from config file (YAML or JSON)
   */
  async addFromConfigFile(
    configPath: string,
    credentials: ProviderCredentials
  ): Promise<ConfigDrivenProvider> {
    const configContent = await fs.readFile(configPath, 'utf-8');
    
    let apiDefinition: APIDefinition;
    if (configPath.endsWith('.yaml') || configPath.endsWith('.yml')) {
      apiDefinition = yaml.parse(configContent);
    } else {
      apiDefinition = JSON.parse(configContent);
    }

    return this.addFromConfig(apiDefinition, credentials);
  }

  /**
   * Add a provider from config object
   */
  async addFromConfig(
    apiDefinition: APIDefinition,
    credentials: ProviderCredentials
  ): Promise<ConfigDrivenProvider> {
    const provider = new ConfigDrivenProvider(apiDefinition, credentials);
    await provider.authenticate();

    this.providers.set(apiDefinition.name, provider);
    await this.credentialStore.set(apiDefinition.name, credentials);

    return provider;
  }

  /**
   * Add a generic provider for any API
   */
  async addGeneric(
    name: string,
    baseUrl: string,
    auth: AuthConfig,
    credentials: ProviderCredentials,
    config?: Partial<ProviderConfig>
  ): Promise<GenericProvider> {
    const providerConfig: ProviderConfig = {
      name,
      baseUrl,
      auth,
      ...config,
    };

    const provider = new GenericProvider(providerConfig, credentials);
    await provider.authenticate();

    this.providers.set(name, provider);
    await this.credentialStore.set(name, credentials);

    return provider;
  }

  /**
   * Get a provider by name
   */
  get<T extends IProvider = IProvider>(name: string): T {
    const provider = this.providers.get(name);
    if (!provider) {
      throw new Error(`Provider '${name}' not found. Available providers: ${this.listProviders().join(', ')}`);
    }
    return provider as T;
  }

  /**
   * Check if provider exists
   */
  has(name: string): boolean {
    return this.providers.has(name);
  }

  /**
   * Remove a provider
   */
  async remove(name: string): Promise<boolean> {
    const removed = this.providers.delete(name);
    if (removed) {
      await this.credentialStore.delete(name);
    }
    return removed;
  }

  /**
   * List all provider names
   */
  listProviders(): string[] {
    return Array.from(this.providers.keys());
  }

  /**
   * Get provider count
   */
  count(): number {
    return this.providers.size;
  }

  /**
   * Clear all providers
   */
  clear(): void {
    this.providers.clear();
  }

  /**
   * Bulk add providers from configuration
   */
  async bulkAddFromConfigs(configs: Array<{
    type: 'openapi' | 'config' | 'generic';
    name: string;
    credentials: ProviderCredentials;
    [key: string]: any;
  }>): Promise<void> {
    for (const config of configs) {
      try {
        switch (config.type) {
          case 'openapi':
            if (config.specUrl) {
              await this.addFromOpenAPIUrl(config.name, config.specUrl, config.credentials, config);
            } else if (config.spec) {
              await this.addFromOpenAPISpec(config.name, config.spec, config.credentials, config);
            }
            break;
          case 'config':
            if (config.configPath) {
              await this.addFromConfigFile(config.configPath, config.credentials);
            } else if (config.definition) {
              await this.addFromConfig(config.definition, config.credentials);
            }
            break;
          case 'generic':
            await this.addGeneric(config.name, config.baseUrl, config.auth, config.credentials, config);
            break;
        }
        console.log(`✓ Added provider: ${config.name}`);
      } catch (error) {
        console.error(`✗ Failed to add provider ${config.name}:`, error);
      }
    }
  }

  /**
   * Get all providers as a map
   */
  getAllProviders(): Map<string, IProvider> {
    return new Map(this.providers);
  }
}
