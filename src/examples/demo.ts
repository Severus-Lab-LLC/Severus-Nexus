import { SeverusNexus} from '../index';

/**
 * Simple demo that works without any API keys
 * Uses free public APIs for demonstration
 */
async function demo() {
  console.log('═'.repeat(60));
  console.log('   🚀 Severus Nexus - LIVE DEMO');
  console.log('═'.repeat(60));
  console.log();

  const gateway = new SeverusNexus();

  // ============================================
  // Demo 1: JSONPlaceholder (Fake REST API)
  // ============================================
  console.log('📝 Demo 1: Generic Provider with JSONPlaceholder');
  console.log('─'.repeat(60));

  const jsonapi = await gateway.addGeneric(
    'jsonplaceholder',
    'https://jsonplaceholder.typicode.com',
    { type: 'none' },
    {}
  );

  console.log('✓ Provider added\n');

  // GET request
  console.log('Making GET /posts/1...');
  const post = await jsonapi.callGet('/posts/1');
  console.log(`✓ Title: "${post.data.title}"`);
  console.log(`  Body: ${post.data.body.substring(0, 50)}...\n`);

  // POST request
  console.log('Making POST /posts...');
  const newPost = await jsonapi.callPost('/posts', {
    title: 'Hello from Severus Nexus',
    body: 'This is a test post created by the gateway',
    userId: 1,
  });
  console.log(`✓ Created post with ID: ${newPost.data.id}\n`);

  // ============================================
  // Demo 2: Config-Driven Provider
  // ============================================
  console.log('\n' + '─'.repeat(60));
  console.log('📋 Demo 2: Config-Driven Provider');
  console.log('─'.repeat(60));

  const customAPI = await gateway.addFromConfig(
    {
      name: 'posts-api',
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
          queryParams: ['userId'],
        },
        get_comments: {
          method: 'GET',
          path: '/posts/{postId}/comments',
          pathParams: ['postId'],
        },
      },
    },
    {}
  );

  console.log('✓ Config-driven provider created');
  console.log(`  Endpoints: ${customAPI.getEndpoints().join(', ')}\n`);

  // Use auto-generated methods
  console.log('Calling auto-generated method: getPost({ id: 5 })...');
  const postResult = await (customAPI as any).getPost({ id: 5 });
  console.log(`✓ Retrieved: "${postResult.data.title}"\n`);

  console.log('Calling auto-generated method: listPosts({ userId: 1 })...');
  const postsResult = await (customAPI as any).listPosts({ userId: 1 });
  console.log(`✓ Found ${postsResult.data.length} posts by user 1\n`);

  console.log('Calling auto-generated method: getComments({ postId: 1 })...');
  const commentsResult = await (customAPI as any).getComments({ postId: 1 });
  console.log(`✓ Found ${commentsResult.data.length} comments on post 1\n`);

  // ============================================
  // Demo 3: OpenAPI Provider
  // ============================================
  console.log('\n' + '─'.repeat(60));
  console.log('🔌 Demo 3: OpenAPI Provider with PetStore');
  console.log('─'.repeat(60));

  try {
    const petstore = await gateway.addFromOpenAPIUrl(
      'petstore',
      'https://petstore3.swagger.io/api/v3/openapi.json',
      {},
      { auth: { type: 'none' } }
    );

    console.log('✓ OpenAPI spec loaded');
    const operations = petstore.getOperations();
    console.log(`  Found ${operations.length} operations\n`);
    console.log('  Sample operations:');
    operations.slice(0, 5).forEach((op) => console.log(`    - ${op}`));
    console.log();

    // Use auto-generated method
    console.log('Calling auto-generated method: findPetsByStatus...');
    const pets = await (petstore as any).findPetsByStatus({ status: 'available' });
    console.log(`✓ Found ${pets.data?.length || 0} available pets`);
    if (pets.data && pets.data.length > 0) {
      console.log(`  First pet: ${pets.data[0].name || 'Unnamed'} (${pets.data[0].status})`);
    }
  } catch (error: any) {
    console.log(`⚠️  OpenAPI demo error: ${error.message}`);
  }

  // ============================================
  // Gateway Statistics
  // ============================================
  console.log('\n' + '═'.repeat(60));
  console.log('📊 Gateway Statistics');
  console.log('═'.repeat(60));
  console.log(`Total providers loaded: ${gateway.count()}`);
  console.log(`Provider names: ${gateway.listProviders().join(', ')}`);
  console.log();

  // ============================================
  // Provider Management Demo
  // ============================================
  console.log('🔧 Provider Management');
  console.log('─'.repeat(60));
  console.log(`Has 'jsonplaceholder': ${gateway.has('jsonplaceholder')}`);
  console.log(`Has 'non-existent': ${gateway.has('non-existent')}`);
  
  console.log('\nRemoving jsonplaceholder...');
  await gateway.remove('jsonplaceholder');
  console.log(`✓ Removed. Current count: ${gateway.count()}`);

  console.log('\n' + '═'.repeat(60));
  console.log('   ✅ DEMO COMPLETED SUCCESSFULLY!');
  console.log('═'.repeat(60));
  console.log();
  console.log('💡 Next steps:');
  console.log('  1. Check out examples/ directory for more advanced usage');
  console.log('  2. Create your own API configs in configs/providers/');
  console.log('  3. Add your API credentials to .env file');
  console.log('  4. Run: npm run example:advanced');
  console.log();
}

// Run the demo
demo().catch((error) => {
  console.error('\n❌ Demo failed:', error);
  process.exit(1);
});
