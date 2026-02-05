# How Severus Nexus Works - Runtime Magic Explained ✨

## The Magic: Runtime Method Generation (Not Build Time!)

When you ask **"are endpoints generated at build or runtime?"** - the answer is:

### 🔮 **RUNTIME** - Endpoints are generated MAGICALLY when you load the API!

Here's exactly how it works:

## Step-by-Step: What Happens Under The Hood

### Example 1: Loading a Config File

```typescript
const stripe = await gateway.addFromConfigFile(
  './configs/providers/stripe.yaml',
  { token: 'sk_test_...' }
);

// NOW you can call methods that DIDN'T EXIST before:
const customer = await stripe.createCustomer({ email: 'test@test.com' });
```

**What happened?**

1. **Load Phase** (`addFromConfigFile`):
   ```
   Read YAML file → Parse endpoints → Create provider instance
   ```

2. **Method Generation** (inside `ConfigDrivenProvider` constructor):
   ```typescript
   // For each endpoint in config:
   for (const [name, definition] of endpoints) {
     const methodName = toCamelCase(name); // 'create_customer' → 'createCustomer'
     
     // Dynamically add method to the provider object!
     this[methodName] = async (params) => {
       return this.executeEndpoint(name, params);
     };
   }
   ```

3. **Now the method EXISTS**:
   ```typescript
   stripe.createCustomer  // ← This method was just created!
   ```

### Example 2: OpenAPI Spec

```typescript
const petstore = await gateway.addFromOpenAPIUrl(
  'petstore',
  'https://petstore3.swagger.io/api/v3/openapi.json',
  {}
);

// Methods auto-generated from spec!
const pets = await petstore.findPetsByStatus({ status: 'available' });
```

**What happened?**

1. **Fetch Phase**:
   ```
   HTTP GET → OpenAPI Spec JSON → Parse paths and operations
   ```

2. **Method Generation** (inside `OpenAPIProvider.loadSpec`):
   ```typescript
   // For each operation in spec:
   Object.entries(spec.paths).forEach(([path, methods]) => {
     Object.entries(methods).forEach(([method, operation]) => {
       const operationId = operation.operationId || generateId(method, path);
       
       // Dynamically create method!
       this[operationId] = async (params) => {
         return this.executeOperation(operationId, params);
       };
     });
   });
   ```

3. **Methods are LIVE**:
   ```typescript
   petstore.findPetsByStatus   // ← Just created from spec!
   petstore.addPet             // ← Just created from spec!
   petstore.updatePet          // ← Just created from spec!
   ```

## Why Runtime? The Advantages

✅ **No Code Generation Step** - Just load and use  
✅ **Dynamic** - Add/remove APIs at runtime  
✅ **Flexible** - Load from files, URLs, or objects  
✅ **TypeScript Compatible** - Still get type hints with proper casting  
✅ **Hot Reload** - Change configs without rebuilding  

## TypeScript Support (Even with Runtime Generation!)

TypeScript doesn't know about dynamically created methods, so you have two options:

### Option 1: Cast to `any` (Quick & Easy)
```typescript
const stripe = await gateway.addFromConfigFile('./stripe.yaml', creds);
const customer = await (stripe as any).createCustomer({ email: 'test@test.com' });
```

### Option 2: Generate Type Definitions (Type-Safe!)
```bash
# Generate TypeScript types from your config
npm run api:generate-types ./configs/providers/stripe.yaml
```

This creates `stripe.types.ts`:
```typescript
import { StripeProvider } from './stripe.types';

const stripe = gateway.get<StripeProvider>('stripe');
const customer = await stripe.createCustomer({ email: 'test@test.com' });
//                          ^^^^^^^^^^^^^^ - TypeScript knows this method!
```

---

# CLI Commands - Managing APIs Like a Pro 🚀

## Installation & Setup

### As a Project Dependency

```bash
# Install in your project
npm install severus-nexus
# or
pnpm add severus-nexus
```

### As a Global Tool (Optional)

```bash
npm install -g severus-nexus
# or
pnpm add -g severus-nexus

# Then use anywhere:
api-gateway add https://api.example.com/openapi.json myapi
```

## Command Reference

### 1. `api:add` - Pull OpenAPI/Swagger Spec

Automatically download an OpenAPI spec and create a config file.

```bash
npm run api:add <openapi-url> <name>
# or
pnpm api:add <openapi-url> <name>
```

**Examples:**

```bash
# Add Stripe API (if they had public OpenAPI)
npm run api:add https://stripe.com/openapi.json stripe

# Add PetStore demo API
npm run api:add https://petstore3.swagger.io/api/v3/openapi.json petstore

# Add your custom API
npm run api:add https://api.yourcompany.com/v1/openapi.json company-api
```

**What it does:**

1. ✅ Downloads the OpenAPI spec
2. ✅ Converts it to a simplified YAML config
3. ✅ Saves to `configs/providers/<name>.yaml`
4. ✅ Saves full spec to `configs/providers/<name>.openapi.json`
5. ✅ Registers the API in `.api-gateway-registry.json`
6. ✅ Shows you how to use it!

**Output:**
```
📥 Fetching OpenAPI spec from https://petstore3.swagger.io/api/v3/openapi.json...
✓ Fetched spec for: Swagger Petstore v1.0.0
✓ Config saved to: configs/providers/petstore.yaml
✓ Full spec saved to: configs/providers/petstore.openapi.json

✅ API "petstore" added successfully!

Usage in code:
  const api = await gateway.addFromConfigFile('configs/providers/petstore.yaml', { token: 'your-token' });
```

### 2. `api:apply` - Apply Custom Config

Validate and register your custom API definition.

```bash
npm run api:apply <config-path>
# or
pnpm api:apply <config-path>
```

**Examples:**

```bash
# Apply a config you created
npm run api:apply ./configs/providers/myapi.yaml

# Apply existing configs
npm run api:apply ./configs/providers/stripe.yaml
npm run api:apply ./configs/providers/github.yaml
```

**What it does:**

1. ✅ Validates the config structure
2. ✅ Checks required fields (name, baseUrl, endpoints)
3. ✅ Registers the API
4. ✅ Shows available methods that will be generated

**Output:**
```
📋 Applying config from ./configs/providers/stripe.yaml...
✓ Config validated: stripe
  Base URL: https://api.stripe.com/v1
  Endpoints: 15
✓ Added new API registration

✅ Config applied successfully!

Available methods will be generated at runtime:
  - api.createCustomer(...)
  - api.getCustomer(...)
  - api.listCustomers(...)
  - api.createCharge(...)
  ... and 11 more
```

### 3. `api:list` - List All APIs

See all registered APIs in your project.

```bash
npm run api:list
# or
pnpm api:list
```

**Output:**
```
📚 Registered APIs:

📦 stripe
   Type: config
   Config: configs/providers/stripe.yaml
   Added: 2/5/2026, 10:30:00 AM

📦 github
   Type: config
   Config: configs/providers/github.yaml
   Added: 2/5/2026, 10:31:15 AM

📦 petstore
   Type: openapi
   Config: configs/providers/petstore.yaml
   Added: 2/5/2026, 10:35:42 AM

Total: 3 API(s) registered
```

### 4. `api:generate-types` - Generate TypeScript Types

Generate TypeScript type definitions from your config for full type safety!

```bash
npm run api:generate-types <config-path>
# or
pnpm api:generate-types <config-path>
```

**Examples:**

```bash
npm run api:generate-types ./configs/providers/stripe.yaml
npm run api:generate-types ./configs/providers/github.yaml
```

**What it creates:**

A `.types.ts` file next to your config with TypeScript interfaces:

```typescript
// stripe.types.ts
import { APIResponse } from 'severus-nexus';

export interface StripeProvider {
  createCustomer(params: {
    email?: any;
    name?: any;
    description?: any;
    phone?: any;
    metadata?: any;
  }): Promise<APIResponse<any>>;

  getCustomer(params: {
    id?: any;
  }): Promise<APIResponse<any>>;

  // ... all other methods
}
```

**Then use with full type safety:**

```typescript
import { StripeProvider } from './configs/providers/stripe.types';

const stripe = gateway.get<StripeProvider>('stripe');
const customer = await stripe.createCustomer({
  email: 'test@test.com',
  name: 'John Doe'
});
// ↑ TypeScript knows all parameters!
```

---

## Complete Workflow Example

### Scenario: Adding a New API

**Step 1: Find the OpenAPI Spec**
```bash
# Let's add the JSONPlaceholder API (example)
# (Note: This is a made-up URL for demonstration)
npm run api:add https://jsonplaceholder.typicode.com/openapi.json jsonplaceholder
```

**Step 2: (Optional) Edit the Config**
```bash
# The config is created at: configs/providers/jsonplaceholder.yaml
# Edit it to customize endpoints, add rate limiting, etc.
```

**Step 3: Apply the Config**
```bash
npm run api:apply ./configs/providers/jsonplaceholder.yaml
```

**Step 4: (Optional) Generate Types**
```bash
npm run api:generate-types ./configs/providers/jsonplaceholder.yaml
```

**Step 5: Use in Your Code**
```typescript
import { SeverusNexus} from 'severus-nexus';
import { JsonplaceholderProvider } from './configs/providers/jsonplaceholder.types';

const gateway = new SeverusNexus();

const api = await gateway.addFromConfigFile(
  './configs/providers/jsonplaceholder.yaml',
  { token: 'not-needed-for-public-api' }
);

// Cast to typed interface
const typedApi = api as JsonplaceholderProvider;

// Full type safety!
const posts = await typedApi.listPosts({ userId: 1 });
```

---

## Creating Custom Configs (Without OpenAPI)

If an API doesn't have OpenAPI, create a config manually:

**1. Create `configs/providers/myapi.yaml`:**

```yaml
name: myapi
baseUrl: https://api.example.com/v1
auth:
  type: bearer  # or api_key, basic, oauth2

# Optional: Rate limiting
rateLimit:
  maxRequests: 60
  windowMs: 60000  # 60 requests per minute

# Optional: Retry logic
retry:
  maxRetries: 3
  retryDelay: 1000
  exponentialBackoff: true

endpoints:
  # GET endpoint
  get_user:
    method: GET
    path: /users/{id}
    pathParams:
      - id
    description: Get user by ID

  # POST endpoint
  create_user:
    method: POST
    path: /users
    bodyParams:
      - name
      - email
      - age
    description: Create a new user

  # List with query params
  list_users:
    method: GET
    path: /users
    queryParams:
      - page
      - limit
      - sort
```

**2. Apply the config:**
```bash
npm run api:apply ./configs/providers/myapi.yaml
```

**3. Use it:**
```typescript
const api = await gateway.addFromConfigFile(
  './configs/providers/myapi.yaml',
  { token: process.env.MY_API_TOKEN }
);

// Methods auto-generated!
const user = await (api as any).getUser({ id: '123' });
const users = await (api as any).listUsers({ page: 1, limit: 20 });
```

---

## Registry File (`.api-gateway-registry.json`)

The CLI maintains a registry of all your APIs:

```json
{
  "apis": [
    {
      "name": "stripe",
      "type": "config",
      "configPath": "configs/providers/stripe.yaml",
      "addedAt": "2026-02-05T10:30:00.000Z"
    },
    {
      "name": "petstore",
      "type": "openapi",
      "configPath": "configs/providers/petstore.yaml",
      "addedAt": "2026-02-05T10:35:00.000Z"
    }
  ]
}
```

This file:
- ✅ Tracks all registered APIs
- ✅ Used by `api:list` command
- ✅ Can be committed to version control
- ✅ Helps team members see what APIs are available

---

## Publishing to NPM

When you're ready to share your package:

**1. Update package.json:**
```json
{
  "name": "@your-org/severus-nexus",
  "version": "1.0.0",
  "repository": "https://github.com/your-org/severus-nexus"
}
```

**2. Build:**
```bash
npm run build
```

**3. Publish:**
```bash
npm publish --access public
```

**4. Others can install:**
```bash
npm install @your-org/severus-nexus
# or
pnpm add @your-org/severus-nexus
```

---

## Summary: The Complete Picture

```
1. DESIGN TIME (You)
   ↓
   Create config.yaml OR find OpenAPI spec URL
   ↓
   
2. CLI COMMAND (Prep)
   ↓
   npm run api:add <url> <name>     ← Pull from OpenAPI
        OR
   npm run api:apply <config>       ← Register custom config
   ↓
   
3. RUNTIME (Your App)
   ↓
   gateway.addFromConfigFile(...)   ← Load config
   ↓
   MAGIC! Methods generated dynamically
   ↓
   api.createCustomer(...)          ← Call generated method
   ↓
   HTTP Request → API → Response
```

**Key Point:** Endpoints are **generated at runtime** when you load the config, not during build/compile time!

---

## Questions & Answers

**Q: Do I need to rebuild after adding an API?**  
A: No! Just run `npm run api:add` or `api:apply`, then use it immediately.

**Q: Can I add APIs at runtime in my app?**  
A: Yes! The CLI is just for convenience. You can call `gateway.addFromConfigFile()` anytime.

**Q: What about TypeScript types?**  
A: Use `npm run api:generate-types` to create type definitions, or cast to `any`.

**Q: Can I modify configs without CLI?**  
A: Absolutely! Edit YAML files directly, then optionally run `api:apply` to validate.

**Q: How do I share APIs with my team?**  
A: Commit the `configs/` directory and `.api-gateway-registry.json` to git!

---

Made with ✨ magic and TypeScript
