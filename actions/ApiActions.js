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
        const response = await axios.post(ENDPOINTS.registration, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Registration API error:', error?.response);
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
    }
};

export const userGoogleRegistration = async (data) => {
    try {
        const response = await axios.post(ENDPOINTS.googleRegistration, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Registration API error:', error?.response?.data);
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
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
        const response = await axios.post(ENDPOINTS.verifyOtp, data);
        return [response.status, response.data];
    } catch (error) {
        console.log('Registration API error:', error?.response?.data);
        return [error?.response?.status || 500, error?.response?.data || 'An error occurred'];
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
        const response = await axios.get(`${ENDPOINTS.startedcompetitions}?category_id=${category_id}`, {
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
        const response = await axios.get(`${ENDPOINTS.startedtournaments}?category_id=${category_id}`, {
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
        const response = await axios.get(ENDPOINTS.profile + (username ? `?username=${username}` : ''), {
            headers: {
              Authorization: `Bearer ${token}`,
            },
        });
        return [response.status, response.data];
    } catch (error) {
        console.log(error?.response, '|||', error?.response?.status);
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
        const response = await axios.get(ENDPOINTS.specificCompetition + id + '/' + compType + '/', {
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