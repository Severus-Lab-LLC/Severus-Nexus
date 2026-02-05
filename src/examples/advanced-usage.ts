import {
  SeverusNexus,
  EncryptedFileCredentialStore,
  GenericProvider,
} from '../index';
import * as dotenv from 'dotenv';

// Load environment variables
dotenv.config();

/**
 * Advanced usage example with:
 * - Encrypted credential storage
 * - Rate limiting
 * - Retry logic
 * - Multiple authentication types
 * - Error handling
 */
async function main() {
  console.log('🚀 Severus Nexus - Advanced Usage Example\n');

  // ============================================
  // 1. Setup Encrypted Credential Store
  // ============================================
  console.log('🔐 Setting up encrypted credential store...');
  
  const credStore = new EncryptedFileCredentialStore(
    './credentials.enc',
    process.env.ENCRYPTION_KEY || 'my-super-secret-key-at-least-32-chars-long!!'
  );

  await credStore.load();
  console.log('✓ Credential store initialized\n');

  // Initialize gateway with credential store
  const gateway = new SeverusNexus(credStore);

  // ============================================
  // 2. Add Multiple Providers with Different Auth
  // ============================================
  console.log('📝 Adding providers with different authentication...\n');

  // API Key Authentication (Header)
  if (process.env.OPENAI_API_KEY) {
    const openai = await gateway.addGeneric(
      'openai',
      'https://api.openai.com/v1',
      {
        type: 'api_key',
        key: 'Authorization',
        value: `Bearer ${process.env.OPENAI_API_KEY}`,
        location: 'header',
      },
      {},
      {
        rateLimit: {
          maxRequests: 60,
          windowMs: 60000, // 60 requests per minute
        },
        retry: {
          maxRetries: 3,
          retryDelay: 1000,
          exponentialBackoff: true,
        },
        timeout: 30000,
      }
    );
    console.log('✓ OpenAI provider added (API Key auth)');
  }

  // Bearer Token Authentication
  if (process.env.GITHUB_TOKEN) {
    const github = await gateway.addFromConfigFile(
      './configs/providers/github.yaml',
      { token: process.env.GITHUB_TOKEN }
    );
    console.log('✓ GitHub provider added (Bearer auth)');
  }

  // Basic Authentication
  const basicAuthAPI = await gateway.addGeneric(
    'basic-auth-api',
    'https://httpbin.org',
    {
      type: 'basic',
      username: 'user',
      password: 'pass',
    },
    {},
    {
      timeout: 10000,
    }
  );
  console.log('✓ Basic Auth API added (Basic auth)');

  // No Authentication
  const publicAPI = await gateway.addGeneric(
    'public-api',
    'https://api.github.com',
    { type: 'none' },
    {},
    {
      headers: {
        'User-Agent': 'severus-nexus',
      },
    }
  );
  console.log('✓ Public API added (No auth)\n');

  // ============================================
  // 3. Demonstrate Rate Limiting
  // ============================================
  console.log('⏱️  Demonstrating rate limiting...');
  
  try {
    const start = Date.now();
    const requests = [];

    // Make multiple requests that will be rate-limited
    for (let i = 0; i < 5; i++) {
      requests.push(
        publicAPI.callGet('/repos/microsoft/vscode')
      );
    }

    await Promise.all(requests);
    const duration = Date.now() - start;
    console.log(`✓ Made 5 requests in ${duration}ms (rate limiting in effect)\n`);
  } catch (error: any) {
    console.log(`⚠️  Rate limit example: ${error.message}\n`);
  }

  // ============================================
  // 4. Demonstrate Retry Logic
  // ============================================
  console.log('🔄 Demonstrating retry logic...');
  
  try {
    // This will likely fail and retry
    const result = await basicAuthAPI.call({
      method: 'GET',
      endpoint: '/delay/2', // Simulate slow endpoint
      timeout: 1500, // Short timeout to trigger retry
    });
    console.log('✓ Request succeeded (possibly after retries)\n');
  } catch (error: any) {
    console.log(`✓ Request failed after retries: ${error.message}\n`);
  }

  // ============================================
  // 5. Real API Usage Examples
  // ============================================
  
  // GitHub API
  if (gateway.has('github')) {
    console.log('🐙 Using GitHub API...');
    try {
      const github = gateway.get('github') as any;
      
      // Get authenticated user
      const user = await github.getAuthenticatedUser();
      console.log(`✓ Authenticated as: ${user.data.login}`);

      // List repositories
      const repos = await github.listUserRepos({
        username: user.data.login,
        per_page: 5,
      });
      console.log(`✓ Found ${repos.data.length} repositories\n`);
    } catch (error: any) {
      console.log(`⚠️  GitHub example: ${error.message}\n`);
    }
  }

  // OpenAI API
  if (gateway.has('openai')) {
    console.log('🤖 Using OpenAI API...');
    try {
      const openai = gateway.get<GenericProvider>('openai');
      
      const completion = await openai.callPost('/completions', {
        model: 'gpt-3.5-turbo-instruct',
        prompt: 'Say hello in 3 words',
        max_tokens: 10,
      });
      console.log('✓ AI Response:', completion.data.choices[0].text.trim());
    } catch (error: any) {
      console.log(`⚠️  OpenAI example: ${error.message}\n`);
    }
  }

  // ============================================
  // 6. Error Handling Examples
  // ============================================
  console.log('\n❌ Demonstrating error handling...');
  
  try {
    // Try to get non-existent provider
    gateway.get('non-existent');
  } catch (error: any) {
    console.log(`✓ Caught expected error: ${error.message}`);
  }

  try {
    // Try to call non-existent endpoint
    await publicAPI.callGet('/this/endpoint/does/not/exist');
  } catch (error: any) {
    console.log(`✓ Caught API error: ${error.message}`);
  }

  // ============================================
  // 7. Provider Management
  // ============================================
  console.log('\n📊 Provider Management:');
  console.log(`Total providers: ${gateway.count()}`);
  console.log(`Providers: ${gateway.listProviders().join(', ')}`);

  // Store credentials for next run
  await credStore.save();
  console.log('\n💾 Credentials saved securely');

  console.log('\n✅ Advanced example completed successfully!');
}

// Run the example
main().catch((error) => {
  console.error('❌ Example failed:', error);
  process.exit(1);
});
