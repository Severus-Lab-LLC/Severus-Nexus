#!/usr/bin/env node

import * as fs from 'fs/promises';
import * as path from 'path';
import axios from 'axios';
import * as yaml from 'yaml';
import { OpenAPISpec } from '../types';

/**
 * CLI tool for Severus Nexus
 * Commands:
 *   add <url> <name>           - Pull OpenAPI spec and create config
 *   apply <config-path>        - Validate and register config
 *   list                       - List all registered APIs
 *   generate-types <config>    - Generate TypeScript types from config
 */

const CONFIGS_DIR = path.join(process.cwd(), 'configs', 'providers');
const REGISTRY_FILE = path.join(process.cwd(), '.api-gateway-registry.json');

interface APIRegistry {
  apis: {
    name: string;
    type: 'openapi' | 'config';
    configPath: string;
    addedAt: string;
  }[];
}

class GatewayCLI {
  private async ensureConfigsDir(): Promise<void> {
    await fs.mkdir(CONFIGS_DIR, { recursive: true });
  }

  private async loadRegistry(): Promise<APIRegistry> {
    try {
      const content = await fs.readFile(REGISTRY_FILE, 'utf-8');
      return JSON.parse(content);
    } catch {
      return { apis: [] };
    }
  }

  private async saveRegistry(registry: APIRegistry): Promise<void> {
    await fs.writeFile(REGISTRY_FILE, JSON.stringify(registry, null, 2));
  }

  /**
   * Pull OpenAPI spec and create config file
   */
  async addOpenAPI(url: string, name: string): Promise<void> {
    console.log(`📥 Fetching OpenAPI spec from ${url}...`);

    try {
      const response = await axios.get<OpenAPISpec>(url);
      const spec = response.data;

      console.log(`✓ Fetched spec for: ${spec.info.title} v${spec.info.version}`);

      // Create config from OpenAPI spec
      const config = this.openAPIToConfig(spec, name);

      await this.ensureConfigsDir();
      const configPath = path.join(CONFIGS_DIR, `${name}.yaml`);
      await fs.writeFile(configPath, yaml.stringify(config));

      console.log(`✓ Config saved to: ${configPath}`);

      // Also save the full OpenAPI spec for reference
      const specPath = path.join(CONFIGS_DIR, `${name}.openapi.json`);
      await fs.writeFile(specPath, JSON.stringify(spec, null, 2));
      console.log(`✓ Full spec saved to: ${specPath}`);

      // Update registry
      const registry = await this.loadRegistry();
      registry.apis.push({
        name,
        type: 'openapi',
        configPath,
        addedAt: new Date().toISOString(),
      });
      await this.saveRegistry(registry);

      console.log(`\n✅ API "${name}" added successfully!`);
      console.log(`\nUsage in code:`);
      console.log(`  const api = await gateway.addFromConfigFile('${configPath}', { token: 'your-token' });`);
      console.log(`  // or use OpenAPI directly:`);
      console.log(`  const api = await gateway.addFromOpenAPIUrl('${name}', '${url}', { token: 'your-token' });`);
    } catch (error: any) {
      console.error(`❌ Failed to fetch OpenAPI spec: ${error.message}`);
      process.exit(1);
    }
  }

  /**
   * Convert OpenAPI spec to simplified config
   */
  private openAPIToConfig(spec: OpenAPISpec, name: string): any {
    const baseUrl = spec.servers?.[0]?.url || '';
    
    const endpoints: any = {};
    
    // Convert first 20 endpoints (to keep config manageable)
    let count = 0;
    for (const [path, methods] of Object.entries(spec.paths)) {
      if (count >= 20) break;

      for (const [method, operation] of Object.entries(methods)) {
        if (!['get', 'post', 'put', 'patch', 'delete'].includes(method.toLowerCase())) continue;
        if (count >= 20) break;

        const operationId = operation.operationId || this.generateOperationId(method, path);
        
        const pathParams: string[] = [];
        const queryParams: string[] = [];
        const bodyParams: string[] = [];

        if (operation.parameters) {
          operation.parameters.forEach((param: any) => {
            if (param.in === 'path') pathParams.push(param.name);
            if (param.in === 'query') queryParams.push(param.name);
          });
        }

        // For POST/PUT/PATCH, assume body params from requestBody
        if (['post', 'put', 'patch'].includes(method.toLowerCase()) && operation.requestBody) {
          // Add some common body params as placeholders
          bodyParams.push('body');
        }

        endpoints[operationId] = {
          method: method.toUpperCase(),
          path,
          ...(pathParams.length > 0 && { pathParams }),
          ...(queryParams.length > 0 && { queryParams }),
          ...(bodyParams.length > 0 && { bodyParams }),
          ...(operation.summary && { description: operation.summary }),
        };

        count++;
      }
    }

    return {
      name,
      baseUrl,
      auth: {
        type: 'bearer',
        comment: 'Set appropriate auth type for your API',
      },
      version: spec.info.version,
      endpoints,
    };
  }

  private generateOperationId(method: string, path: string): string {
    const parts = path
      .split('/')
      .filter(Boolean)
      .map((part, index) => {
        if (part.startsWith('{')) {
          return 'By' + part.slice(1, -1).charAt(0).toUpperCase() + part.slice(2, -1);
        }
        return index === 0 ? part : part.charAt(0).toUpperCase() + part.slice(1);
      });

    return method.toLowerCase() + parts.join('');
  }

  /**
   * Validate and register a config file
   */
  async applyConfig(configPath: string): Promise<void> {
    console.log(`📋 Applying config from ${configPath}...`);

    try {
      const content = await fs.readFile(configPath, 'utf-8');
      let config: any;

      if (configPath.endsWith('.yaml') || configPath.endsWith('.yml')) {
        config = yaml.parse(content);
      } else {
        config = JSON.parse(content);
      }

      // Validate required fields
      if (!config.name) throw new Error('Config must have a "name" field');
      if (!config.baseUrl) throw new Error('Config must have a "baseUrl" field');
      if (!config.endpoints) throw new Error('Config must have an "endpoints" field');

      console.log(`✓ Config validated: ${config.name}`);
      console.log(`  Base URL: ${config.baseUrl}`);
      console.log(`  Endpoints: ${Object.keys(config.endpoints).length}`);

      // Update registry
      const registry = await this.loadRegistry();
      const existingIndex = registry.apis.findIndex(api => api.name === config.name);
      
      const apiEntry = {
        name: config.name,
        type: 'config' as const,
        configPath,
        addedAt: new Date().toISOString(),
      };

      if (existingIndex >= 0) {
        registry.apis[existingIndex] = apiEntry;
        console.log(`✓ Updated existing API registration`);
      } else {
        registry.apis.push(apiEntry);
        console.log(`✓ Added new API registration`);
      }

      await this.saveRegistry(registry);

      console.log(`\n✅ Config applied successfully!`);
      console.log(`\nUsage in code:`);
      console.log(`  const api = await gateway.addFromConfigFile('${configPath}', credentials);`);
      console.log(`\nAvailable methods will be generated at runtime:`);
      Object.keys(config.endpoints).slice(0, 5).forEach(endpoint => {
        const methodName = endpoint.replace(/_([a-z])/g, (_: any, letter: string) => letter.toUpperCase());
        console.log(`  - api.${methodName}(...)`);
      });
      if (Object.keys(config.endpoints).length > 5) {
        console.log(`  ... and ${Object.keys(config.endpoints).length - 5} more`);
      }
    } catch (error: any) {
      console.error(`❌ Failed to apply config: ${error.message}`);
      process.exit(1);
    }
  }

  /**
   * List all registered APIs
   */
  async listAPIs(): Promise<void> {
    const registry = await this.loadRegistry();

    if (registry.apis.length === 0) {
      console.log('📭 No APIs registered yet.');
      console.log('\nAdd an API with:');
      console.log('  npm run api:add <openapi-url> <name>');
      console.log('  npm run api:apply <config-path>');
      return;
    }

    console.log('📚 Registered APIs:\n');
    
    for (const api of registry.apis) {
      console.log(`📦 ${api.name}`);
      console.log(`   Type: ${api.type}`);
      console.log(`   Config: ${api.configPath}`);
      console.log(`   Added: ${new Date(api.addedAt).toLocaleString()}`);
      console.log('');
    }

    console.log(`Total: ${registry.apis.length} API(s) registered`);
  }

  /**
   * Generate TypeScript types from config
   */
  async generateTypes(configPath: string): Promise<void> {
    console.log(`🔧 Generating TypeScript types from ${configPath}...`);

    try {
      const content = await fs.readFile(configPath, 'utf-8');
      let config: any;

      if (configPath.endsWith('.yaml') || configPath.endsWith('.yml')) {
        config = yaml.parse(content);
      } else {
        config = JSON.parse(content);
      }

      const typesContent = this.generateTypeDefinitions(config);
      
      const typesPath = configPath.replace(/\.(yaml|yml|json)$/, '.types.ts');
      await fs.writeFile(typesPath, typesContent);

      console.log(`✅ Types generated: ${typesPath}`);
    } catch (error: any) {
      console.error(`❌ Failed to generate types: ${error.message}`);
      process.exit(1);
    }
  }

  private generateTypeDefinitions(config: any): string {
    const { name, endpoints } = config;
    const className = name.charAt(0).toUpperCase() + name.slice(1) + 'Provider';

    let types = `/**
 * Auto-generated types for ${name} API
 * Generated at: ${new Date().toISOString()}
 */

import { APIResponse } from 'severus-nexus';

export interface ${className} {
`;

    for (const [endpointName, endpoint] of Object.entries(endpoints as any)) {
      const methodName = endpointName.replace(/_([a-z])/g, (_: any, letter: string) => letter.toUpperCase());
      const ep = endpoint as any;
      
      // Generate parameter type
      const allParams = [
        ...(ep.pathParams || []),
        ...(ep.queryParams || []),
        ...(ep.bodyParams || []),
      ];

      if (allParams.length > 0) {
        types += `  ${methodName}(params: {
    ${allParams.map((param: string) => `${param}?: any;`).join('\n    ')}
  }): Promise<APIResponse<any>>;

`;
      } else {
        types += `  ${methodName}(): Promise<APIResponse<any>>;

`;
      }
    }

    types += `}
`;

    return types;
  }
}

// CLI Entry Point
async function main() {
  const cli = new GatewayCLI();
  const args = process.argv.slice(2);
  const command = args[0];

  console.log('🚀 Severus Nexus CLI\n');

  switch (command) {
    case 'add':
      if (args.length < 3) {
        console.error('Usage: npm run api:add <openapi-url> <name>');
        process.exit(1);
      }
      await cli.addOpenAPI(args[1], args[2]);
      break;

    case 'apply':
      if (args.length < 2) {
        console.error('Usage: npm run api:apply <config-path>');
        process.exit(1);
      }
      await cli.applyConfig(args[1]);
      break;

    case 'list':
      await cli.listAPIs();
      break;

    case 'generate-types':
      if (args.length < 2) {
        console.error('Usage: npm run api:generate-types <config-path>');
        process.exit(1);
      }
      await cli.generateTypes(args[1]);
      break;

    default:
      console.log('Available commands:');
      console.log('  add <url> <name>           Pull OpenAPI spec and create config');
      console.log('  apply <config-path>        Validate and register config');
      console.log('  list                       List all registered APIs');
      console.log('  generate-types <config>    Generate TypeScript types');
      console.log('');
      console.log('Examples:');
      console.log('  npm run api:add https://petstore3.swagger.io/api/v3/openapi.json petstore');
      console.log('  npm run api:apply ./configs/providers/stripe.yaml');
      console.log('  npm run api:list');
      console.log('  npm run api:generate-types ./configs/providers/stripe.yaml');
      break;
  }
}

main().catch(console.error);
