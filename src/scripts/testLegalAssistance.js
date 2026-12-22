import axios from 'axios';

const API_URL = 'http://localhost:5000/api';

// Test admin token - replace with actual admin token
const ADMIN_TOKEN = 'YOUR_ADMIN_TOKEN_HERE';

async function testLegalAssistanceEndpoints() {
    console.log('🧪 Testing Legal Assistance Endpoints\n');

    try {
        // Test 1: Get all legal assistance requests (Admin)
        console.log('1. Testing GET /api/admin/legal-assistance');
        try {
            const response = await axios.get(`${API_URL}/admin/legal-assistance`, {
                headers: { Authorization: `Bearer ${ADMIN_TOKEN}` }
            });
            console.log('✅ Success:', response.data);
            console.log(`   Found ${response.data.data?.requests?.length || 0} requests\n`);
        } catch (error) {
            console.log('❌ Error:', error.response?.data || error.message);
            console.log('   (This is expected if no admin token or no requests exist)\n');
        }

        // Test 2: Get stats
        console.log('2. Testing GET /api/admin/legal-assistance/stats');
        try {
            const response = await axios.get(`${API_URL}/admin/legal-assistance/stats`, {
                headers: { Authorization: `Bearer ${ADMIN_TOKEN}` }
            });
            console.log('✅ Success:', response.data);
            console.log('\n');
        } catch (error) {
            console.log('❌ Error:', error.response?.data || error.message);
            console.log('   (This is expected if no admin token)\n');
        }

        // Test 3: Check if routes are registered
        console.log('3. Testing if legal assistance routes are registered');
        try {
            const response = await axios.get(`${API_URL}/admin/legal-assistance`, {
                headers: { Authorization: `Bearer invalid_token` }
            });
            console.log('   Response:', response.status);
        } catch (error) {
            if (error.response?.status === 401) {
                console.log('✅ Route is registered (401 Unauthorized - token validation working)');
            } else if (error.response?.status === 404) {
                console.log('❌ Route NOT found (404 - routes not registered properly)');
            } else {
                console.log(`   Response status: ${error.response?.status}`);
                console.log('   Error:', error.response?.data || error.message);
            }
        }

        console.log('\n✨ Test completed!\n');
        console.log('📝 To fully test:');
        console.log('1. Login as admin to get a valid token');
        console.log('2. Replace ADMIN_TOKEN in this script');
        console.log('3. Run the script again');
        console.log('4. Or test via Postman/Insomnia\n');

    } catch (error) {
        console.error('💥 Unexpected error:', error.message);
    }
}

// Run tests
testLegalAssistanceEndpoints();
