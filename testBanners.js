// Test script to check banner API response
import { getBanners } from './actions/ApiActions';

const testBanners = async () => {
  try {
    console.log('Testing banners API...');
    const result = await getBanners(null);
    console.log('Banner API Status Code:', result[0]);
    console.log('Banner API Response Structure:', JSON.stringify(result[1], null, 2));
    
    if (result[0] === 200) {
      console.log('✅ Banner API is working');
      console.log('Response keys:', Object.keys(result[1] || {}));
      
      if (Array.isArray(result[1])) {
        console.log('📱 Direct array response with', result[1].length, 'items');
      } else if (result[1]?.banners) {
        console.log('📱 Banners in .banners property:', result[1].banners.length);
      } else if (result[1]?.data) {
        console.log('📱 Banners in .data property:', result[1].data.length);
      } else {
        console.log('❌ Unknown response structure');
      }
    } else {
      console.log('❌ Banner API failed');
      console.log('Error:', result[1]);
    }
  } catch (error) {
    console.error('❌ Banner API test failed:', error);
  }
};

// Export for use in components
export default testBanners;