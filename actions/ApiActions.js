import axios from "axios";
import { ENDPOINTS, MusicAPI, MusciAPIKey } from "./APIs";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { ToastAndroid } from "react-native";

// Configure axios defaults
axios.defaults.timeout = 30000; // 30 second timeout
axios.defaults.headers.post['Content-Type'] = 'application/json';

// Network connectivity test function
export const testNetworkConnectivity = async () => {
    try {
        console.log('Testing network connectivity to:', ENDPOINTS.login);
        const response = await axios.get('http://httpbin.org/get', { timeout: 5000 });
        console.log('External network test successful:', response.status);
        
        // Test server connectivity
        const serverTest = await axios.get(ENDPOINTS.login.replace('/login/', '/'), { timeout: 5000 });
        console.log('Server connectivity test successful:', serverTest.status);
        return true;
    } catch (error) {
        console.log('Network connectivity test failed:', error.message);
        console.log('Error code:', error.code);
        return false;
    }
};


const logoutUser = async(navigation)=>{
    await AsyncStorage.removeItem('AuthToken');
    await AsyncStorage.removeItem('AuthUser');
    await AsyncStorage.removeItem('AuthId');
    await AsyncStorage.removeItem('RegAuthId');
    await AsyncStorage.removeItem('AuthEmail');
    await AsyncStorage.removeItem('AuthName');
    await AsyncStorage.removeItem('AuthPhone');
    await AsyncStorage.removeItem('AuthImage');
    ToastAndroid.show('Session expired, please login!', ToastAndroid.SHORT);
    navigation.navigate('Login');
};

const getAuthToken = async () => {
    try {
        const token = await AsyncStorage.getItem("AuthToken");
        console.log('Token:', token);
        return token || null;
    } catch (error) {
        console.error("Error fetching AuthToken:", error);
        return null;
    }
};

export const userRegistration = async (data) => {
    try {
        console.log('Registration endpoint:', ENDPOINTS.registration);
        console.log('Registration data:', data);
        const response = await axios.post(ENDPOINTS.registration, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Registration API error - Full error:', error);
        console.log('Registration API error - Response:', error?.response);
        console.log('Registration API error - Response data:', error?.response?.data);
        console.log('Registration API error - Response status:', error?.response?.status);
        console.log('Registration API error - Network error code:', error?.code);
        console.log('Registration API error - Message:', error?.message);
        console.log('Registration API error - Config URL:', error?.config?.url);
        
        if (error?.code === 'ERR_NETWORK') {
            console.log('NETWORK ERROR: Cannot reach registration server');
            console.log('Check if server is running at:', ENDPOINTS.registration);
        }
        
        return [error?.response?.status || 500, error?.response?.data || 'Network error: Cannot reach server'];
    }
};

export const userGoogleRegistration = async (data) => {
    try {
        console.log('Google Registration endpoint:', ENDPOINTS.googleRegistration);
        console.log('Google Registration data:', data);
        const response = await axios.post(ENDPOINTS.googleRegistration, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Google Registration API error - Full error:', error);
        console.log('Google Registration API error - Response:', error?.response);
        console.log('Google Registration API error - Response data:', error?.response?.data);
        console.log('Google Registration API error - Response status:', error?.response?.status);
        console.log('Google Registration API error - Network error code:', error?.code);
        console.log('Google Registration API error - Message:', error?.message);
        
        if (error?.code === 'ERR_NETWORK') {
            console.log('NETWORK ERROR: Cannot reach Google registration server');
            console.log('Check if server is running at:', ENDPOINTS.googleRegistration);
        }
        
        return [error?.response?.status || 500, error?.response?.data || 'Network error: Cannot reach server'];
    }
};

export const userLogin = async (data) => {
    try {
        console.log('ENDPOINTS.login>>>', ENDPOINTS.login)
        console.log('Login data being sent:', data);
        
        // Test basic connectivity
        console.log('Testing network connectivity...');
        
        const response = await axios.post(ENDPOINTS.login, data, {
            timeout: 15000,
            headers: {
                'Content-Type': 'application/json',
                'Accept': 'application/json',
            }
        });
        console.log('Login successful:', response.status, response.data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Login API error - Full error:', error);
        console.log('Login API error - Response:', error?.response);
        console.log('Login API error - Response data:', error?.response?.data);
        console.log('Login API error - Response status:', error?.response?.status);
        console.log('Login API error - Network error:', error?.code);
        console.log('Login API error - Message:', error?.message);
        console.log('Login API error - Config:', error?.config?.url);
        
        // Test if it's a network connectivity issue
        if (error?.code === 'ERR_NETWORK') {
            console.log('NETWORK ERROR: Cannot reach server. Possible causes:');
            console.log('1. Server is down or not accessible');
            console.log('2. Wrong IP address or URL');
            console.log('3. Network connectivity issues');
            console.log('4. Firewall blocking the connection');
            console.log('5. Testing on real device without proper network access');
        }
        
        return [error?.response?.status || 500, error?.response?.data || 'Network error: Cannot reach server'];
    }
};

export const verifyOtp = async (data) => {
    try {
        console.log('OTP Verification endpoint:', ENDPOINTS.verifyOtp);
        console.log('OTP Verification data:', data);
        const response = await axios.post(ENDPOINTS.verifyOtp, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('OTP Verification API error - Full error:', error);
        console.log('OTP Verification API error - Response:', error?.response);
        console.log('OTP Verification API error - Response data:', error?.response?.data);
        console.log('OTP Verification API error - Response status:', error?.response?.status);
        console.log('OTP Verification API error - Network error code:', error?.code);
        console.log('OTP Verification API error - Message:', error?.message);
        
        if (error?.code === 'ERR_NETWORK') {
            console.log('NETWORK ERROR: Cannot reach OTP verification server');
            console.log('Check if server is running at:', ENDPOINTS.verifyOtp);
        }
        
        return [error?.response?.status || 500, error?.response?.data || 'Network error: Cannot reach server'];
    }
};

export const contactUs = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.contactUs, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('Registration API error:', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const searchMusic = async (query = 'diljit') => {
    const options = {
        method: 'GET',
        url: MusicAPI,
        params: { q: query },
        headers: {
            'x-rapidapi-key': MusciAPIKey,
            'x-rapidapi-host': 'deezerdevs-deezer.p.rapidapi.com'
        }
    };
    try {
        const response = await axios.request(options);
        return response.data.data;
    } catch (error) {
        return false;
    }
};

export const mergeVideo = async (navigation, data, onUploadProgress = null) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.mergeVideo, data, {
            headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onUploadProgress && progressEvent.total) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    console.log('🔄 mergeVideo progress:', percentCompleted + '%', 
                               'loaded:', progressEvent.loaded, 
                               'total:', progressEvent.total);
                    onUploadProgress(percentCompleted);
                } else if (onUploadProgress) {
                    console.log('⚠️ mergeVideo progress event missing total:', progressEvent);
                }
            },
            timeout: 120000, // 2 minute timeout for video merging
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('Error:', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const removeTempVideo = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.removeTempVideo, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('Error:', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getCategories = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.categories, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getBanners = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.banners, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });

        console.log('Banners response:', response.data);
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getCompetitions = async (navigation, category_id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(`${ENDPOINTS.competitions}?category_id=${category_id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getqueries = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(`${ENDPOINTS.queriesHistory}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};


export const getpastevents = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(`${ENDPOINTS.pastEvents}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getStartedCompetitions = async (navigation, category_id) => {
    try {
        const token = await getAuthToken();
        // Build URL with category_id only if it's provided and not empty
        const url = category_id && category_id !== '' 
            ? `${ENDPOINTS.startedcompetitions}?category_id=${category_id}`
            : ENDPOINTS.startedcompetitions;
        console.log('🎯 Competitions API URL:', url);
        const response = await axios.get(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getTournaments = async (navigation, category_id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(`${ENDPOINTS.tournaments}?category_id=${category_id}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};


export const getStartedTournaments = async (navigation, category_id) => {
    try {
        const token = await getAuthToken();
        // Build URL with category_id only if it's provided and not empty
        const url = category_id && category_id !== '' 
            ? `${ENDPOINTS.startedtournaments}?category_id=${category_id}`
            : ENDPOINTS.startedtournaments;
        console.log('🏆 Tournaments API URL:', url);
        const response = await axios.get(url, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getPaymentHistory = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.paymentHistory, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const myCompetitions = async (navigation, username=null) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.myCompetitions + (username ? `?username=${username}` : ''), {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const postCreate = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.patch(ENDPOINTS.postCreate, data, {
            headers: {
              'Authorization': `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
          });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const listParticipantsVideos = async (navigation, params = {}) => {
    try {
        const token = await getAuthToken();

        const response = await axios.get(ENDPOINTS.listParticipantsVideos, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
            params: params,
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401) {
            await logoutUser(navigation);
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const userVideos = async (navigation, username=null) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.userVideos + (username ? `?username=${username}` : ''), {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const postLikes = async (navigation, post_id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.postLikes + post_id, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const likePost = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.likePost, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const postComments = async (navigation, post_id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.postComments + post_id, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const postComment = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.postComment, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const makePayment = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.makePayment, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const profile = async (navigation, username=null) => {
    try {
        const token = await getAuthToken();
        console.log('📡 Profile API Request:', {
            endpoint: ENDPOINTS.profile + (username ? `?username=${username}` : ''),
            token: token ? 'Token present' : 'No token',
            username: username
        });
        
        const response = await axios.get(ENDPOINTS.profile + (username ? `?username=${username}` : ''), {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        
        console.log('✅ Profile API Response Status:', response.status);
        console.log('✅ Profile API Response Headers:', response.headers);
        console.log('✅ Profile API Response Data (Full):', JSON.stringify(response.data, null, 2));
        console.log('✅ Profile API Response Data Keys:', Object.keys(response.data || {}));
        
        // Log specific fields that are commonly used
        if (response.data) {
            console.log('👤 Profile Fields Available:');
            console.log('  - ID:', response.data.id);
            console.log('  - Username:', response.data.username);
            console.log('  - Email:', response.data.email);
            console.log('  - First Name:', response.data.first_name);
            console.log('  - Last Name:', response.data.last_name);
            console.log('  - Phone:', response.data.phone);
            console.log('  - Profile Image:', response.data.profile_image);
            console.log('  - Date Joined:', response.data.date_joined);
            console.log('  - Is Active:', response.data.is_active);
            console.log('  - Wallet Balance:', response.data.wallet_balance);
            console.log('  - Referral Code:', response.data.referral_code);
            console.log('  - Total Earnings:', response.data.total_earnings);
            console.log('  - Total Referrals:', response.data.total_referrals);
        }
        
        return [response.status, response.data];
    } catch (error) {
        console.log('❌ Profile API Error - Full Error:', error);
        console.log('❌ Profile API Error - Response:', error?.response);
        console.log('❌ Profile API Error - Response Data:', error?.response?.data);
        console.log('❌ Profile API Error - Response Status:', error?.response?.status);
        console.log('❌ Profile API Error - Message:', error?.message);
        console.log('❌ Profile API Error - Code:', error?.code);
        
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const updateProfile = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        console.log('data>>>', data);
        const response = await axios.patch(ENDPOINTS.profile, data, {
            headers: {
             'Content-Type': 'multipart/form-data',
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data)
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getLeaderBoard = async (navigation, id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.leaderBoard, {competition_id: id}, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const fetchSpecificCompetition = async (navigation, id, compType='null') => {
    try {
        const token = await getAuthToken();
        const endpoint = ENDPOINTS.specificCompetition + id + '/' + compType + '/';
        
        console.log('🏆 Fetching Specific Competition/Tournament:');
        console.log('   - Endpoint:', endpoint);
        console.log('   - Competition ID:', id);
        console.log('   - Competition Type:', compType);
        console.log('   - Token:', token ? 'Present' : 'Missing');
        
        const response = await axios.get(endpoint, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        
        console.log('✅ Competition/Tournament API Response Status:', response.status);
        console.log('✅ Competition/Tournament API Response (Full):', JSON.stringify(response.data, null, 2));
        
        // Log specific tournament/competition fields
        if (response.data) {
            console.log('🎯 Competition/Tournament Fields:');
            console.log('   - ID:', response.data.id);
            console.log('   - Name:', response.data.name);
            console.log('   - Competition Type:', response.data.competition_type);
            console.log('   - Start Date:', response.data.start_date);
            console.log('   - End Date:', response.data.end_date);
            console.log('   - Registration Open Date:', response.data.registration_open_date);
            console.log('   - Registration Close Date:', response.data.registration_close_date);
            console.log('   - Is Participated:', response.data.is_participated);
            console.log('   - Is Done:', response.data.is_done);
            console.log('   - User Has Paid:', response.data.user_has_paid);
            console.log('   - Can Participate:', response.data.can_participate);
            console.log('   - Reg Open:', response.data.reg_open);
            console.log('   - Max Participants:', response.data.max_participants);
            console.log('   - Remaining Slots:', response.data.remaining_slots);
            
            // For tournaments, check nested competition object
            if (response.data.competition_type === 'tournament' && response.data.competition) {
                console.log('🎪 Nested Tournament Competition Object:');
                console.log('     - Competition ID:', response.data.competition.id);
                console.log('     - Competition Name:', response.data.competition.name);
                console.log('     - Competition Start Date:', response.data.competition.start_date);
                console.log('     - Competition Registration Open Date:', response.data.competition.registration_open_date);
                console.log('     - Competition Registration Close Date:', response.data.competition.registration_close_date);
                console.log('     - Competition User Has Paid:', response.data.competition.user_has_paid);
                console.log('     - Competition Is Participated:', response.data.competition.is_participated);
            }
        }
        
        return [response.status, response.data];
    } catch (error) {
        console.log('❌ Competition/Tournament API Error:', error);
        console.log('❌ Competition/Tournament API Error Response:', error?.response?.data);
        console.log('❌ Competition/Tournament API Error Status:', error?.response?.status);
        console.log('❌ Competition/Tournament API Error Message:', error?.message);
        
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const saveTempParticipant = async (navigation, data, onUploadProgress = null) => {
    try {
        const token = await getAuthToken();
        console.log('📤 Starting saveTempParticipant API call');
        
        const response = await axios.post(ENDPOINTS.saveTempParticipant, data, {
            headers: {
              Authorization: `Bearer ${token}`,
              'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent) => {
                if (onUploadProgress && progressEvent.total && progressEvent.total > 0) {
                    const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
                    console.log('📤 saveTempParticipant progress:', percentCompleted + '%', 
                               'loaded:', (progressEvent.loaded / 1024 / 1024).toFixed(2) + 'MB', 
                               'total:', (progressEvent.total / 1024 / 1024).toFixed(2) + 'MB');
                    onUploadProgress(percentCompleted);
                } else if (onUploadProgress && progressEvent.loaded) {
                    // Fallback for when total is not available
                    const loadedMB = (progressEvent.loaded / 1024 / 1024).toFixed(2);
                    console.log('📤 saveTempParticipant progress (no total):', loadedMB + 'MB loaded');
                    // Estimate progress based on typical video sizes
                    const estimatedProgress = Math.min(95, (progressEvent.loaded / (50 * 1024 * 1024)) * 100);
                    onUploadProgress(Math.round(estimatedProgress));
                } else if (onUploadProgress) {
                    console.log('⚠️ saveTempParticipant progress event:', progressEvent);
                }
            },
            timeout: 120000, // 120 second timeout for very large videos from phone cameras
            maxContentLength: Infinity,
            maxBodyLength: Infinity
        });
        
        console.log('✅ saveTempParticipant successful:', response.status);
        return [response.status, response.data];
    } catch (error) {
        console.log('❌ saveTempParticipant error:', error);
        console.log('❌ Error response data:', error?.response?.data);
        console.log('❌ Error status:', error?.response?.status);
        console.log('❌ Error message:', error?.message);
        console.log('❌ Error code:', error?.code);
        
        // More specific error messages for common issues
        let errorMessage = 'Upload failed. Please try again.';
        
        if (error?.code === 'ECONNABORTED' || error?.message?.includes('timeout')) {
            errorMessage = 'Upload timed out. Your video might be too large. Try compressing it first.';
        } else if (error?.code === 'ERR_NETWORK') {
            errorMessage = 'Network error. Check your internet connection and try again.';
        } else if (error?.response?.status === 413) {
            errorMessage = 'Video file is too large for upload. Please compress or choose a smaller video.';
        } else if (error?.response?.status === 415) {
            errorMessage = 'Video format not supported. Please try with an MP4 file.';
        } else if (error?.response?.data?.message) {
            errorMessage = error.response.data.message;
        }
        
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        
        return [error?.response?.status || 500, errorMessage];
    }
};

export const prizeBreakdown = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(`${ENDPOINTS.prizeBreakdown}?id=${data.id}&type=${data.type}`, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const deleteUserBank = async (navigation, id) => {
    try {
        const token = await getAuthToken();
        const response = await axios.delete(ENDPOINTS.bankDetails, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const fetchUserBank = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.bankDetails, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const saveUserBank = async (navigation, data) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.bankDetails, data, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const withdrawReqCreate = async (navigation, amount) => {
    try {
        const token = await getAuthToken();
        const response = await axios.post(ENDPOINTS.withdrawalRequest, {amount: amount}, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const walletHistory = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.walletHistory, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const referralHistory = async (navigation) => {
    try {
        const token = await getAuthToken();
        const response = await axios.get(ENDPOINTS.referralHistory, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('error?.response?.data>>>', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const deleteParticipant = async (navigation, competitionId) => {
    try {
        const token = await getAuthToken();
        const response = await axios.delete(ENDPOINTS.deleteParticipant, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            data: {
                competition_id: competitionId
            }
        });
        return [response.status, response.data];
    } catch (error) {
        console.log('Delete participant error:', error?.response?.data);
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const getActiveCompetitionVideos = async (navigation) => {
    try {
        const token = await getAuthToken();
        
        console.log('🏃 Fetching Active Competition Videos...');
        console.log('   - Endpoint:', ENDPOINTS.activeCompetitionVideos);
        console.log('   - Token:', token ? 'Present' : 'Missing');
        
        const response = await axios.get(ENDPOINTS.activeCompetitionVideos, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        
        console.log('✅ Active Competition Videos API Response Status:', response.status);
        console.log('✅ Active Competition Videos API Response (Full):', JSON.stringify(response.data, null, 2));
        
        // Log response structure for debugging
        if (response.data) {
            console.log('🎯 Active Competition Videos Response Structure:');
            console.log('   - Response Type:', Array.isArray(response.data) ? 'Array' : 'Object');
            console.log('   - Data Keys:', Object.keys(response.data));
            
            if (Array.isArray(response.data)) {
                console.log('   - Total Videos:', response.data.length);
                if (response.data.length > 0) {
                    console.log('   - First Video Sample:', JSON.stringify(response.data[0], null, 2));
                }
            } else if (response.data.results) {
                console.log('   - Total Videos (from results):', response.data.results.length);
                if (response.data.results.length > 0) {
                    console.log('   - First Video Sample:', JSON.stringify(response.data.results[0], null, 2));
                }
            }
        }
        
        return [response.status, response.data];
    } catch (error) {
        console.log('❌ Active Competition Videos API Error:', error);
        console.log('❌ Active Competition Videos Error Response:', error?.response?.data);
        console.log('❌ Active Competition Videos Error Status:', error?.response?.status);
        console.log('❌ Active Competition Videos Error Message:', error?.message);
        
        if (error?.response?.status === 401){
            await logoutUser(navigation)
        }
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};