import { SeverusNexus, ConfigDrivenProvider } from '../index';
import * as dotenv from 'dotenv';

dotenv.config();

/**
 * Config-driven provider example
 * Demonstrates how to use YAML/JSON configuration files
 */
async function main() {
  console.log('📋 Config-Driven Provider Example\n');

  const gateway = new SeverusNexus();

  // ============================================
  // 1. Load from YAML Configuration
  // ============================================
  console.log('Loading Stripe provider from YAML config...');

  const stripeKey = process.env.STRIPE_API_KEY || 'sk_test_demo';
  const stripe = await gateway.addFromConfigFile(
    './configs/providers/stripe.yaml',
    { token: stripeKey }
  );

  console.log('✓ Stripe provider loaded');
  console.log(`Base URL: ${stripe['config'].baseUrl}`);
  console.log(`Available endpoints: ${stripe.getEndpoints().length}\n`);

  // ============================================
  // 2. Use Auto-Generated Methods
  // ============================================
  console.log('Available methods on Stripe provider:');
  const endpoints = stripe.getEndpoints();
  endpoints.slice(0, 10).forEach((endpoint) => {
    const def = stripe.getEndpointDefinition(endpoint);
    const methodName = endpoint.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
    console.log(`  - ${methodName}() -> ${def?.method} ${def?.path}`);
  });

  // ============================================
  // 3. Make API Calls
  // ============================================
  if (process.env.STRIPE_API_KEY) {
    console.log('\n🔑 Making real Stripe API calls...\n');

    try {
      // List customers
      console.log('1. Listing customers...');
      const customers = await (stripe as any).listCustomers({ limit: 3 });
      console.log(`   Found ${customers.data.data?.length || 0} customers`);

      // Create a customer
      console.log('\n2. Creating a new customer...');
      const newCustomer = await (stripe as any).createCustomer({
        email: 'test@example.com',
        name: 'Test Customer',
        metadata: { created_by: 'severus-nexus' },
      });
      console.log(`   Created customer: ${newCustomer.data.id}`);

      // Get the customer
      console.log('\n3. Retrieving the customer...');
      const customer = await (stripe as any).getCustomer({ id: newCustomer.data.id });
      console.log(`   Retrieved: ${customer.data.name} (${customer.data.email})`);

      // Update the customer
      console.log('\n4. Updating the customer...');
      const updated = await (stripe as any).updateCustomer({
        id: newCustomer.data.id,
        description: 'Updated via Severus Nexus',
      });
      console.log(`   Updated description: ${updated.data.description}`);

      // Delete the customer
      console.log('\n5. Deleting the customer...');
      const deleted = await (stripe as any).deleteCustomer({ id: newCustomer.data.id });
      console.log(`   Deleted: ${deleted.data.deleted ? 'Yes' : 'No'}`);

      console.log('\n✓ All operations completed successfully!');
    } catch (error: any) {
      console.error('Error:', error.message);
    }
  } else {
    console.log('\n⚠️  Set STRIPE_API_KEY environment variable to run live examples');
  }

  // ============================================
  // 4. Load Multiple Providers
  // ============================================
  console.log('\n\n📚 Loading multiple providers...\n');

  const configs = [
    {
      path: './configs/providers/slack.yaml',
      credentials: { token: process.env.SLACK_TOKEN || 'xoxb-demo' },
    },
    {
      path: './configs/providers/github.yaml',
      credentials: { token: process.env.GITHUB_TOKEN || 'ghp_demo' },
    },
  ];

  for (const config of configs) {
    try {
      const provider = await gateway.addFromConfigFile(config.path, config.credentials);
      console.log(`✓ Loaded ${provider['config'].name} with ${provider.getEndpoints().length} endpoints`);
    } catch (error: any) {
      console.log(`✗ Failed to load ${config.path}: ${error.message}`);
    }
  }

  // ============================================
  // 5. Create Config Programmatically
  // ============================================
  console.log('\n\n🔧 Creating provider from programmatic config...\n');

  const customAPI = await gateway.addFromConfig(
    {
      name: 'custom-api',
      baseUrl: 'https://jsonplaceholder.typicode.com',
      auth: { type: 'none' },
      endpoints: {
        get_post: {
          method: 'GET',
          path: '/posts/{id}',
          pathParams: ['id'],
        },
        list_posts: {
          method: 'GET',
          path: '/posts',
          queryParams: ['userId', '_limit'],
        },
        create_post: {
          method: 'POST',
          path: '/posts',
          bodyParams: ['title', 'body', 'userId'],
        },
      },
    },
    {}
  );

  console.log('✓ Created custom-api provider');
  console.log(`Endpoints: ${customAPI.getEndpoints().join(', ')}\n`);

  // Test the custom API
  console.log('Testing custom API...');
  const post = await (customAPI as any).getPost({ id: 1 });
  console.log(`✓ Retrieved post: "${post.data.title}"`);

  const posts = await (customAPI as any).listPosts({ _limit: 3 });
  console.log(`✓ Listed ${posts.data.length} posts`);

  // ============================================
  // Summary
  // ============================================
  console.log('\n\n📊 Gateway Summary:');
  console.log(`Total providers: ${gateway.count()}`);
  console.log(`Providers: ${gateway.listProviders().join(', ')}`);

  console.log('\n✅ Config-driven example completed!');
}

// Run the example
main().catch((error) => {
  console.error('❌ Example failed:', error);
  process.exit(1);
});
