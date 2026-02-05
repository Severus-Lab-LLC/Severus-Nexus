import { SeverusNexus} from '../index';

async function quickTest() {
  console.log('🧪 Quick Test\n');

  const gateway = new SeverusNexus();

  // Test with httpbin.org
  const httpbin = await gateway.addGeneric(
    'httpbin',
    'https://httpbin.org',
    { type: 'none' },
    {}
  );

  console.log('✓ Provider created');

  try {
    const result = await httpbin.callGet('/get', { test: 'value' });
    console.log('✓ GET request successful');
    console.log('  Args:', result.data.args);
  } catch (error: any) {
    console.log('✗ Request failed:', error.message);
  }

  console.log('\n✅ Test completed');
  console.log(`Providers in gateway: ${gateway.listProviders().join(', ')}`);
}

quickTest().catch(console.error);
