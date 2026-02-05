# CLI Quick Reference Guide

## Installation

```bash
# In your project
npm install
# or
pnpm install
```

## Commands

### 📥 Add API from OpenAPI Spec
```bash
npm run api:add <openapi-url> <n>

# Examples:
npm run api:add https://petstore3.swagger.io/api/v3/openapi.json petstore
npm run api:add https://api.example.com/openapi.json myapi
```

### ✅ Apply/Register API Config
```bash
npm run api:apply <config-path>

# Examples:
npm run api:apply ./configs/providers/stripe.yaml
npm run api:apply ./configs/providers/custom-api.yaml
```

### 📋 List All APIs
```bash
npm run api:list
```

### 🔧 Generate TypeScript Types
```bash
npm run api:generate-types <config-path>

# Examples:
npm run api:generate-types ./configs/providers/stripe.yaml
# Creates: ./configs/providers/stripe.types.ts
```

## Usage in Code

### Load API
```typescript
import { SeverusNexus} from 'severus-nexus';

const gateway = new SeverusNexus();

const api = await gateway.addFromConfigFile(
  './configs/providers/stripe.yaml',
  { token: process.env.STRIPE_API_KEY }
);
```

### Call Methods (Generated at Runtime!)
```typescript
// Methods are auto-generated from config
const customer = await (api as any).createCustomer({
  email: 'test@test.com',
  name: 'John Doe'
});

const customers = await (api as any).listCustomers({ limit: 10 });
```

### With Type Safety
```typescript
// After running: npm run api:generate-types ./configs/providers/stripe.yaml
import { StripeProvider } from './configs/providers/stripe.types';

const stripe = gateway.get<StripeProvider>('stripe');
const customer = await stripe.createCustomer({
  email: 'test@test.com',
  name: 'John Doe'
});
// ^ Full TypeScript intellisense!
```

## Config File Format

```yaml
name: myapi
baseUrl: https://api.example.com/v1
auth:
  type: bearer  # api_key, bearer, basic, oauth2, none

# Optional
rateLimit:
  maxRequests: 100
  windowMs: 60000

retry:
  maxRetries: 3
  retryDelay: 1000
  exponentialBackoff: true

endpoints:
  # GET with path params
  get_user:
    method: GET
    path: /users/{id}
    pathParams: [id]
  
  # GET with query params
  list_users:
    method: GET
    path: /users
    queryParams: [page, limit, sort]
  
  # POST with body
  create_user:
    method: POST
    path: /users
    bodyParams: [name, email, age]
  
  # PUT with path and body
  update_user:
    method: PUT
    path: /users/{id}
    pathParams: [id]
    bodyParams: [name, email]
  
  # DELETE
  delete_user:
    method: DELETE
    path: /users/{id}
    pathParams: [id]
```

## Authentication Types

```yaml
# Bearer Token
auth:
  type: bearer
  # token provided via credentials

# API Key (Header)
auth:
  type: api_key
  key: X-API-Key
  location: header
  # value provided via credentials

# API Key (Query)
auth:
  type: api_key
  key: api_key
  location: query
  # value provided via credentials

# Basic Auth
auth:
  type: basic
  # username/password provided via credentials

# OAuth2
auth:
  type: oauth2
  # tokens provided via credentials

# No Auth
auth:
  type: none
```

## Workflow Example

```bash
# 1. Add API from OpenAPI spec
npm run api:add https://api.example.com/openapi.json myapi

# 2. (Optional) Edit the generated config
vim configs/providers/myapi.yaml

# 3. Apply the config
npm run api:apply ./configs/providers/myapi.yaml

# 4. (Optional) Generate TypeScript types
npm run api:generate-types ./configs/providers/myapi.yaml

# 5. List all APIs
npm run api:list

# 6. Use in your code!
```

## Registry File

Location: `.api-gateway-registry.json`

```json
{
  "apis": [
    {
      "name": "stripe",
      "type": "config",
      "configPath": "configs/providers/stripe.yaml",
      "addedAt": "2026-02-05T10:30:00.000Z"
    }
  ]
}
```

Commit this file to version control to share APIs with your team!

## Common Tasks

### Add a New API
```bash
# If it has OpenAPI spec:
npm run api:add <spec-url> <n>

# If not, create config manually:
touch configs/providers/myapi.yaml
# Edit file...
npm run api:apply ./configs/providers/myapi.yaml
```

### Update an API
```bash
# Edit config file
vim configs/providers/myapi.yaml

# Re-apply
npm run api:apply ./configs/providers/myapi.yaml

# Your app will pick up changes on next load
```

### Remove an API
```bash
# Delete config file
rm configs/providers/myapi.yaml

# Clean up registry (optional)
# Edit .api-gateway-registry.json
```

### Share with Team
```bash
# Commit to git:
git add configs/providers/
git add .api-gateway-registry.json
git commit -m "Add MyAPI integration"
git push

# Team members can now:
npm install
npm run api:list  # See all available APIs
```

## Tips

✅ **Runtime Generation** - Methods are created when you load the config, not at build time  
✅ **No Rebuild Needed** - Add/modify APIs without rebuilding your app  
✅ **Type Safety** - Use `api:generate-types` for full TypeScript support  
✅ **Version Control** - Commit configs and registry for team collaboration  
✅ **Hot Reload** - Change configs, reload, use new endpoints immediately  

## Troubleshooting

**"Method not found"**
- Methods are generated at runtime
- Cast to `any`: `(api as any).methodName()`
- Or generate types: `npm run api:generate-types`

**"Config validation failed"**
- Check required fields: name, baseUrl, endpoints
- Verify YAML syntax
- See error message for details

**"OpenAPI fetch failed"**
- Check URL is accessible
- Verify spec is valid OpenAPI 3.0+
- Try downloading manually first

## More Info

- Full docs: `HOW_IT_WORKS.md`
- Getting started: `GETTING_STARTED.md`
- Complete reference: `README.md`
