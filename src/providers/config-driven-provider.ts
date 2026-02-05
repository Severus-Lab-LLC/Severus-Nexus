import { BaseProvider } from '../core/base-provider';
import {
  APIDefinition,
  EndpointDefinition,
  ProviderCredentials,
  RequestConfig,
  APIResponse,
} from '../types';

/**
 * Config-driven provider that generates methods from YAML/JSON definitions
 */
export class ConfigDrivenProvider extends BaseProvider {
  private endpoints: Map<string, EndpointDefinition> = new Map();

  constructor(
    private apiDefinition: APIDefinition,
    credentials: ProviderCredentials
  ) {
    super(apiDefinition, credentials);
    this.loadEndpoints();
    this.generateMethods();
  }

  private loadEndpoints(): void {
    Object.entries(this.apiDefinition.endpoints).forEach(([name, definition]) => {
      this.endpoints.set(name, definition);
    });
  }

  private generateMethods(): void {
    this.endpoints.forEach((definition, name) => {
      const methodName = this.toCamelCase(name);
      
      // Create a method dynamically
      (this as any)[methodName] = async (params: any = {}): Promise<APIResponse> => {
        return this.executeEndpoint(name, params);
      };
    });
  }

  async executeEndpoint(endpointName: string, params: any = {}): Promise<APIResponse> {
    const definition = this.endpoints.get(endpointName);
    
    if (!definition) {
      throw new Error(`Endpoint '${endpointName}' not found in ${this.name}`);
    }

    const requestConfig = this.buildRequestConfig(definition, params);
    return this.request(requestConfig);
  }

  private buildRequestConfig(
    definition: EndpointDefinition,
    params: any
  ): RequestConfig {
    let path = definition.path;
    const pathParams: Record<string, string | number> = {};
    const queryParams: Record<string, any> = {};
    const body: any = {};

    // Extract path parameters
    if (definition.pathParams) {
      definition.pathParams.forEach(param => {
        if (params[param] !== undefined) {
          pathParams[param] = params[param];
        }
      });
    }

    // Extract query parameters
    if (definition.queryParams) {
      definition.queryParams.forEach(param => {
        if (params[param] !== undefined) {
          queryParams[param] = params[param];
        }
      });
    }

    // Extract body parameters
    if (definition.bodyParams) {
      definition.bodyParams.forEach(param => {
        if (params[param] !== undefined) {
          body[param] = params[param];
        }
      });
    } else if (['POST', 'PUT', 'PATCH'].includes(definition.method)) {
      // If no bodyParams specified, use all params not used elsewhere
      const usedParams = new Set([
        ...(definition.pathParams || []),
        ...(definition.queryParams || []),
      ]);
      
      Object.entries(params).forEach(([key, value]) => {
        if (!usedParams.has(key)) {
          body[key] = value;
        }
      });
    }

    return {
      method: definition.method,
      endpoint: path,
      pathParams,
      queryParams: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      body: Object.keys(body).length > 0 ? body : undefined,
      headers: definition.headers,
    };
  }

  private toCamelCase(str: string): string {
    return str
      .replace(/[_-]([a-z])/g, (_, letter) => letter.toUpperCase())
      .replace(/^[A-Z]/, letter => letter.toLowerCase());
  }

  /**
   * Get list of available endpoints
   */
  getEndpoints(): string[] {
    return Array.from(this.endpoints.keys());
  }

  /**
   * Get endpoint definition
   */
  getEndpointDefinition(name: string): EndpointDefinition | undefined {
    return this.endpoints.get(name);
  }

  /**
   * Check if endpoint exists
   */
  hasEndpoint(name: string): boolean {
    return this.endpoints.has(name);
  }
}
