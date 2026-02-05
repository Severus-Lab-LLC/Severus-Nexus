import axios from 'axios';
import { BaseProvider } from '../core/base-provider';
import {
  OpenAPISpec,
  OpenAPIOperation,
  ProviderConfig,
  ProviderCredentials,
  RequestConfig,
  APIResponse,
  HttpMethod,
} from '../types';

/**
 * OpenAPI/Swagger specification-driven provider
 */
export class OpenAPIProvider extends BaseProvider {
  private spec?: OpenAPISpec;
  private operations: Map<string, { method: string; path: string; operation: OpenAPIOperation }> = new Map();

  constructor(
    config: ProviderConfig,
    credentials: ProviderCredentials,
    spec?: OpenAPISpec
  ) {
    super(config, credentials);
    if (spec) {
      this.loadSpec(spec);
    }
  }

  /**
   * Load OpenAPI spec from URL
   */
  async loadSpecFromUrl(url: string): Promise<void> {
    try {
      const response = await axios.get<OpenAPISpec>(url);
      this.loadSpec(response.data);
    } catch (error) {
      throw new Error(`Failed to load OpenAPI spec from ${url}: ${error}`);
    }
  }

  /**
   * Load OpenAPI spec from object
   */
  loadSpec(spec: OpenAPISpec): void {
    this.spec = spec;
    
    // Update base URL from spec if not already set
    if (spec.servers && spec.servers.length > 0 && !this.config.baseUrl) {
      this.config.baseUrl = spec.servers[0].url;
      this.client.defaults.baseURL = this.config.baseUrl;
    }

    this.parseOperations();
    this.generateMethods();
  }

  private parseOperations(): void {
    if (!this.spec) return;

    Object.entries(this.spec.paths).forEach(([path, methods]) => {
      Object.entries(methods).forEach(([method, operation]) => {
        if (this.isValidHttpMethod(method)) {
          const operationId = operation.operationId || this.generateOperationId(method, path);
          this.operations.set(operationId, {
            method: method.toUpperCase(),
            path,
            operation,
          });
        }
      });
    });
  }

  private isValidHttpMethod(method: string): boolean {
    return ['get', 'post', 'put', 'patch', 'delete', 'head', 'options'].includes(method.toLowerCase());
  }

  private generateOperationId(method: string, path: string): string {
    // Generate operation ID from method and path
    // e.g., GET /users/{id} -> getUsersById
    const pathParts = path
      .split('/')
      .filter(Boolean)
      .map((part, index) => {
        if (part.startsWith('{')) {
          return 'By' + part.slice(1, -1).charAt(0).toUpperCase() + part.slice(2, -1);
        }
        return index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1);
      });

    return method.toLowerCase() + pathParts.join('');
  }

  private generateMethods(): void {
    this.operations.forEach((data, operationId) => {
      const methodName = this.toCamelCase(operationId);
      
      (this as any)[methodName] = async (params: any = {}): Promise<APIResponse> => {
        return this.executeOperation(operationId, params);
      };
    });
  }

  async executeOperation(operationId: string, params: any = {}): Promise<APIResponse> {
    const operationData = this.operations.get(operationId);
    
    if (!operationData) {
      throw new Error(`Operation '${operationId}' not found`);
    }

    const { method, path, operation } = operationData;
    const requestConfig = this.buildRequestFromOperation(method, path, operation, params);
    
    return this.request(requestConfig);
  }

  private buildRequestFromOperation(
    method: string,
    path: string,
    operation: OpenAPIOperation,
    params: any
  ): RequestConfig {
    const pathParams: Record<string, string | number> = {};
    const queryParams: Record<string, any> = {};
    const headers: Record<string, string> = {};
    let body: any = undefined;

    // Process parameters
    if (operation.parameters) {
      operation.parameters.forEach(param => {
        const value = params[param.name];
        
        if (value === undefined && param.required) {
          throw new Error(`Required parameter '${param.name}' is missing`);
        }

        if (value !== undefined) {
          switch (param.in) {
            case 'path':
              pathParams[param.name] = value;
              break;
            case 'query':
              queryParams[param.name] = value;
              break;
            case 'header':
              headers[param.name] = value;
              break;
          }
        }
      });
    }

    // Process request body
    if (operation.requestBody) {
      // If params has a 'body' key, use it
      if ('body' in params) {
        body = params.body;
      } else {
        // Otherwise, use all params not already used
        const usedParams = new Set([
          ...Object.keys(pathParams),
          ...Object.keys(queryParams),
          ...Object.keys(headers),
        ]);
        
        body = {};
        Object.entries(params).forEach(([key, value]) => {
          if (!usedParams.has(key)) {
            body[key] = value;
          }
        });

        if (Object.keys(body).length === 0) {
          body = undefined;
        }
      }
    }

    return {
      method: method as HttpMethod,
      endpoint: path,
      pathParams,
      queryParams: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      body,
      headers: Object.keys(headers).length > 0 ? headers : undefined,
    };
  }

  private toCamelCase(str: string): string {
    return str.replace(/[_-]([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  /**
   * Get list of available operations
   */
  getOperations(): string[] {
    return Array.from(this.operations.keys());
  }

  /**
   * Get operation details
   */
  getOperationDetails(operationId: string) {
    return this.operations.get(operationId);
  }

  /**
   * Get OpenAPI spec
   */
  getSpec(): OpenAPISpec | undefined {
    return this.spec;
  }
}
