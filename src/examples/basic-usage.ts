import { SeverusNexus, GenericProvider } from '../index';

/**
 * Basic usage example demonstrating all three provider types
 */
async function main() {
  console.log('🚀 Severus Nexus - Basic Usage Example\n');

  // Initialize the gateway
  const gateway = new SeverusNexus();

  // ============================================
  // 1. GENERIC PROVIDER (Most Flexible)
  // ============================================
  console.log('📝 Adding Generic Provider (JSONPlaceholder API)...');
  
  const jsonPlaceholder = await gateway.addGeneric(
    'jsonplaceholder',
    'https://jsonplaceholder.typicode.com',
    { type: 'none' }, // No auth required
    {}
  );

  console.log('✓ Generic provider added\n');

  // Make requests with the generic provider
  console.log('Making GET request to /posts/1...');
  const post = await jsonPlaceholder.callGet('/posts/1');
  console.log('Post data:', post.data);

  console.log('\nMaking POST request to /posts...');
  const newPost = await jsonPlaceholder.callPost('/posts', {
    title: 'Test Post',
    body: 'This is a test post',
    userId: 1,
  });
  console.log('Created post:', newPost.data);

  // ============================================
  // 2. CONFIG-DRIVEN PROVIDER
  // ============================================
  console.log('\n📋 Adding Config-Driven Provider (from YAML)...');
  
  try {
    // Note: Replace with your actual Stripe API key
    const stripe = await gateway.addFromConfigFile(
      './configs/providers/stripe.yaml',
      { token: process.env.STRIPE_API_KEY || 'sk_test_...' }
    );

    console.log('✓ Config-driven provider added');
    console.log('Available endpoints:', stripe.getEndpoints());

    // Using auto-generated methods
    if (process.env.STRIPE_API_KEY) {
      console.log('\nListing customers...');
      const customers = await (stripe as any).listCustomers({ limit: 5 });
      console.log(`Found ${customers.data.data?.length || 0} customers`);
    }
  } catch (error: any) {
    console.log('⚠️  Stripe example skipped (no API key):', error.message);
  }

  // ============================================
  // 3. OPENAPI PROVIDER
  // ============================================
  console.log('\n🔌 Adding OpenAPI Provider...');
  
  try {
    // Example with PetStore API (free, no auth needed)
    const petstore = await gateway.addFromOpenAPIUrl(
      'petstore',
      'https://petstore3.swagger.io/api/v3/openapi.json',
      {},
      { auth: { type: 'none' } }
    );

    console.log('✓ OpenAPI provider added');
    console.log('Available operations:', petstore.getOperations().slice(0, 10));

    // Using auto-generated methods
    console.log('\nFinding pets by status...');
    const pets = await (petstore as any).findPetsByStatus({ status: 'available' });
    console.log(`Found ${pets.data?.length || 0} available pets`);
  } catch (error: any) {
    console.log('⚠️  OpenAPI example failed:', error.message);
  }

  // ============================================
  // Provider Management
  // ============================================
  console.log('\n📊 Gateway Statistics:');
  console.log(`Total providers: ${gateway.count()}`);
  console.log(`Provider names: ${gateway.listProviders().join(', ')}`);

  console.log('\n✅ Example completed successfully!');
}

// Run the example
main().catch(console.error);
