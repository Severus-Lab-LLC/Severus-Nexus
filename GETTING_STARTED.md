# Getting Started with Severus Nexus

Welcome! This guide will help you get up and running quickly.

## Installation

```bash
cd severus-nexus
npm install
```

## Quick Start (30 seconds)

1. **Run the demo** (works without any setup):
```bash
npm run dev
```

This will run a live demo showing all three provider types.

## Three Ways to Use the Gateway

### 1️⃣ Generic Provider (Quickest)

Use this when you just need to call an API quickly:

```typescript
import { SeverusNexus} from './src/index';

const gateway = new SeverusNexus();

// Add any API in seconds
const api = await gateway.addGeneric(
  'my-api',
  'https://api.example.com',
  { type: 'bearer', token: 'your-token' },
  {}
);

// Start making calls
const data = await api.callGet('/endpoint');
const created = await api.callPost('/endpoint', { key: 'value' });
```

**When to use:**
- Quick API integration
- Simple APIs with few endpoints
- Prototyping

### 2️⃣ Config-Driven Provider (Best for Production)

Create a YAML file defining your API:

```yaml
# configs/providers/myapi.yaml
name: myapi
baseUrl: https://api.example.com
auth:
  type: bearer

endpoints:
  get_user:
    method: GET
    path: /users/{id}
    pathParams: [id]
  
  create_user:
    method: POST
    path: /users
    bodyParams: [name, email]
```

Then use it:

```typescript
const api = await gateway.addFromConfigFile(
  './configs/providers/myapi.yaml',
  { token: 'your-token' }
);

// Auto-generated methods!
const user = await api.getUser({ id: '123' });
const newUser = await api.createUser({ 
  name: 'John',
  email: 'john@example.com' 
});
```

**When to use:**
- Production applications
- APIs with many endpoints
- Team collaboration (config files are easy to share)
- Need consistent API structure

### 3️⃣ OpenAPI Provider (Standards-Compliant)

If the API has an OpenAPI/Swagger spec:

```typescript
const api = await gateway.addFromOpenAPIUrl(
  'petstore',
  'https://petstore3.swagger.io/api/v3/openapi.json',
  {},
  { auth: { type: 'none' } }
);

// All methods auto-generated from spec!
const pets = await api.findPetsByStatus({ status: 'available' });
```

**When to use:**
- API provides OpenAPI/Swagger spec
- Need documentation automatically
- Enterprise APIs

## Authentication Examples

### API Key in Header
```typescript
await gateway.addGeneric('api', 'https://api.example.com', 
  {
    type: 'api_key',
    key: 'X-API-Key',
    value: 'your-key',
    location: 'header'
  }, 
  {}
);
```

### Bearer Token
```typescript
await gateway.addGeneric('api', 'https://api.example.com',
  {
    type: 'bearer',
    token: 'your-token'
  },
  {}
);
```

### Basic Auth
```typescript
await gateway.addGeneric('api', 'https://api.example.com',
  {
    type: 'basic',
    username: 'user',
    password: 'pass'
  },
  {}
);
```

### OAuth2
```typescript
await gateway.addGeneric('api', 'https://api.example.com',
  {
    type: 'oauth2',
    accessToken: 'access-token',
    refreshToken: 'refresh-token',
    tokenUrl: 'https://oauth.example.com/token',
    clientId: 'client-id',
    clientSecret: 'client-secret'
  },
  {}
);
```

## Adding Real APIs

### Example: Stripe

1. Copy the Stripe config (already included):
```bash
# File already exists: configs/providers/stripe.yaml
```

2. Add your API key to `.env`:
```bash
cp .env.example .env
# Edit .env and add: STRIPE_API_KEY=sk_test_...
```

3. Use it:
```typescript
import { SeverusNexus} from './src/index';
import * as dotenv from 'dotenv';
dotenv.config();

const gateway = new SeverusNexus();

const stripe = await gateway.addFromConfigFile(
  './configs/providers/stripe.yaml',
  { token: process.env.STRIPE_API_KEY }
);

// Create a customer
const customer = await stripe.createCustomer({
  email: 'customer@example.com',
  name: 'John Doe'
});

// List customers
const customers = await stripe.listCustomers({ limit: 10 });
```

### Example: GitHub

1. Config already included: `configs/providers/github.yaml`

2. Add token to `.env`:
```env
GITHUB_TOKEN=ghp_your_token_here
```

3. Use it:
```typescript
const github = await gateway.addFromConfigFile(
  './configs/providers/github.yaml',
  { token: process.env.GITHUB_TOKEN }
);

const repos = await github.listUserRepos({ 
  username: 'octocat',
  per_page: 10 
});
```

## Advanced Features

### Rate Limiting

```typescript
await gateway.addGeneric('api', 'https://api.example.com',
  { type: 'bearer', token: 'token' },
  {},
  {
    rateLimit: {
      maxRequests: 100,  // 100 requests
      windowMs: 60000    // per minute
    }
  }
);
```

### Retry on Failure

```typescript
await gateway.addGeneric('api', 'https://api.example.com',
  { type: 'bearer', token: 'token' },
  {},
  {
    retry: {
      maxRetries: 3,
      retryDelay: 1000,
      exponentialBackoff: true
    }
  }
);
```

### Encrypted Credential Storage

```typescript
import { SeverusNexus, EncryptedFileCredentialStore } from './src/index';

const credStore = new EncryptedFileCredentialStore(
  './credentials.enc',
  'your-32-char-minimum-encryption-key'
);

await credStore.load();
const gateway = new SeverusNexus(credStore);

// Credentials are automatically encrypted
```

## Running Examples

```bash
# Quick demo (no API keys needed)
npm run dev

# Basic usage examples
npm run example:basic

# Advanced features
npm run example:advanced

# Config-driven examples
npm run example:config
```

## Creating Your Own API Config

1. Create `configs/providers/yourapi.yaml`:

```yaml
name: yourapi
baseUrl: https://api.yourservice.com
auth:
  type: bearer  # or api_key, basic, oauth2, none

endpoints:
  # GET endpoint
  get_item:
    method: GET
    path: /items/{id}
    pathParams:
      - id
  
  # List endpoint with query params
  list_items:
    method: GET
    path: /items
    queryParams:
      - page
      - limit
      - sort
  
  # Create endpoint
  create_item:
    method: POST
    path: /items
    bodyParams:
      - name
      - description
      - price
  
  # Update endpoint
  update_item:
    method: PUT
    path: /items/{id}
    pathParams:
      - id
    bodyParams:
      - name
      - description
  
  # Delete endpoint
  delete_item:
    method: DELETE
    path: /items/{id}
    pathParams:
      - id
```

2. Use it:

```typescript
const api = await gateway.addFromConfigFile(
  './configs/providers/yourapi.yaml',
  { token: 'your-api-token' }
);

// Auto-generated methods based on config!
const item = await api.getItem({ id: '123' });
const items = await api.listItems({ page: 1, limit: 20 });
const created = await api.createItem({ 
  name: 'Widget',
  description: 'A cool widget',
  price: 29.99 
});
```

## Next Steps

1. ✅ Run the demo: `npm run dev`
2. ✅ Check out example files in `src/examples/`
3. ✅ Create your first API config in `configs/providers/`
4. ✅ Add credentials to `.env`
5. ✅ Start integrating with real APIs!

## Need Help?

- 📖 Read the full README.md
- 🔍 Check examples in `src/examples/`
- 📝 Look at config examples in `configs/providers/`
- 🎯 Review type definitions in `src/types/`

## Common Patterns

### Multiple APIs
```typescript
// Add multiple providers
await gateway.addFromConfigFile('./configs/stripe.yaml', { token: stripeKey });
await gateway.addFromConfigFile('./configs/github.yaml', { token: githubToken });
await gateway.addFromConfigFile('./configs/slack.yaml', { token: slackToken });

// Use them
const stripe = gateway.get('stripe');
const github = gateway.get('github');
const slack = gateway.get('slack');
```

### Error Handling
```typescript
try {
  const result = await api.getUser({ id: '123' });
} catch (error) {
  console.error('API Error:', error.message);
}
```

### Type Safety
```typescript
import { GenericProvider, APIResponse } from './src/index';

const api = gateway.get<GenericProvider>('my-api');
const response: APIResponse<User> = await api.callGet('/users/123');
const user: User = response.data;
```

Happy coding! 🚀
