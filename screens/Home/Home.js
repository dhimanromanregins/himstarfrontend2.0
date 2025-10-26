import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useContext,
} from 'react';
import {
  View,
  Text,
  BackHandler,
  ToastAndroid,
  Dimensions,
  Animated,
  TouchableOpacity,
  StyleSheet,
  Image,
  ScrollView,
  ActivityIndicator,
  Modal,
  RefreshControl,
  FlatList,
  Easing,
  InteractionManager,
  Platform,
  StatusBar,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import Carousel from 'react-native-snap-carousel';
import LinearGradient from 'react-native-linear-gradient';
import QueryIcon from "../../assets/images/query-svgrepo-com.svg"
import HistoryIcon from "../../assets/images/events-svgrepo-com.svg"

import {
  getCategories,
  getBanners,
  getCompetitions,
  getTournaments,
  profile,
} from '../../actions/ApiActions';
import {MainContext} from '../../others/MyContext';
import {BASE_URL} from '../../actions/APIs';
import Video from 'react-native-video';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Helper function for proper image URL construction
const getImageUrl = (profile_image) => {
  if (!profile_image) return null;
  
  if (profile_image.includes('media') || profile_image.startsWith('/media')) {
    return BASE_URL + (profile_image.startsWith('/') ? profile_image.slice(1) : profile_image);
  } else if (profile_image.startsWith('http')) {
    return profile_image;
  } else {
    return BASE_URL + 'media/' + profile_image;
  }
};

const {width} = Dimensions.get('window'); // Get screen width
const padding = 20; // Increased padding for better centering
const sliderWidth = width; // Use full screen width
const itemWidth = width - padding * 2; // Subtract padding from both sides

const Home = ({navigation}) => {
  const [backPressedOnce, setBackPressedOnce] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  // Enhanced Animation Values
  const slideAnimation = useRef(new Animated.Value(-300)).current;
  const overlayOpacity = useRef(new Animated.Value(0)).current;
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const carouselRef = useRef(null);
  const [upcomingCompetitions, setUpcomingCompetitions] = useState([]);
  const [activeCompetitions, setActiveCompetitions] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const {homeReload, setHomeReload} = useContext(MainContext);
  const [activeSlide, setActiveSlide] = useState(0);
  const [profileImage, setProfileImage] = useState(null);
  const [userName, setUserName] = useState('');
  const [currentCate, setCurrentCate] = useState(null);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [videoDuration, setVideoDuration] = useState(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [shouldAutoplay, setShouldAutoplay] = useState(true);
  const autoplayTimeoutRef = useRef(null);
  
  // Debug function to check and set profile image
  const debugProfileImage = async () => {
    try {
      // Check all AsyncStorage keys
      const keys = await AsyncStorage.getAllKeys();
      console.log('🔍 All AsyncStorage keys:', keys);
      
      // Check specific keys
      const authImage = await AsyncStorage.getItem('AuthImage');
      const profileImage = await AsyncStorage.getItem('profile_image');
      const userPicture = await AsyncStorage.getItem('userPicture');
      const authUser = await AsyncStorage.getItem('AuthUser');
      
      console.log('� Storage values:');
      console.log('  - AuthImage:', authImage);
      console.log('  - profile_image:', profileImage);
      console.log('  - userPicture:', userPicture);
      console.log('  - AuthUser:', authUser);
      
      // If no image is found, set a test image for debugging
      if (!authImage && !profileImage && !userPicture) {
        console.log('⚠️ No profile image found, setting test image');
        // Set a test image path that might exist on your server
        await AsyncStorage.setItem('AuthImage', 'media/profile_pictures/default.jpg');
        fetchProfileImage();
      }
    } catch (error) {
      console.log('❌ Error debugging profile image:', error);
    }
  };
  
  // API Caching and Optimization States
  const [apiCache, setApiCache] = useState({
    categories: { data: [], timestamp: null, isLoading: false },
    banners: { data: [], timestamp: null, isLoading: false },
    competitions: { data: { active: [], upcoming: [] }, timestamp: null, isLoading: false, categoryFilter: null },
    tournaments: { data: [], timestamp: null, isLoading: false, categoryFilter: null }
  });
  const [isInitialLoad, setIsInitialLoad] = useState(true);
  const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes cache
  
  // Smart loading states
  const [loadingStates, setLoadingStates] = useState({
    categories: false,
    banners: false,
    competitions: false,
    tournaments: false
  });
  
  // Debounce timer ref
  const debounceTimer = useRef(null);

  // Cache utility functions
  const isCacheValid = (cacheItem) => {
    if (!cacheItem.timestamp) return false;
    return (Date.now() - cacheItem.timestamp) < CACHE_DURATION;
  };

  const updateCache = (key, data, categoryFilter = null) => {
    setApiCache(prev => ({
      ...prev,
      [key]: {
        data,
        timestamp: Date.now(),
        isLoading: false,
        categoryFilter
      }
    }));
  };

  const setCacheLoading = (key, isLoading) => {
    setApiCache(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        isLoading
      }
    }));
    
    // Update individual loading states for more granular control
    setLoadingStates(prev => ({
      ...prev,
      [key]: isLoading
    }));
  };

  // Check if any critical data is loading
  const isAnyDataLoading = () => {
    return Object.values(loadingStates).some(loading => loading) || 
           Object.values(apiCache).some(cache => cache.isLoading);
  };

  // Debounced filter apply to prevent rapid successive calls
  const debouncedFilterApply = (id) => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    debounceTimer.current = setTimeout(() => {
      filterApply(id);
    }, 300); // 300ms debounce
  };

  const fetchProfileFromAPI = async () => {
    try {
      console.log('📡 Fetching profile from API...');
      const result = await profile(navigation);
      
      if (result[0] === 200) {
        const profileData = result[1];

        
        // Extract profile information
        const {
          profile_image,
          first_name,
          last_name,
          username,
          email
        } = profileData;
        
        // Update AsyncStorage with fresh data
        if (profile_image) {
          await AsyncStorage.setItem('AuthImage', profile_image);
          setProfileImage(profile_image);
          console.log('📸 Updated profile image from API:', profile_image);
        }
        
        if (first_name || last_name || username) {
          const fullName = `${first_name || ''} ${last_name || ''}`.trim() || username || 'User';
          await AsyncStorage.setItem('AuthName', fullName);
          setUserName(fullName);
          console.log('👤 Updated user name from API:', fullName);
        }
        
        console.log('📸 Final profile image URL:', getImageUrl(profile_image));
        return true;
      } else {
        console.log('❌ Profile API failed:', result[0], result[1]);
        return false;
      }
    } catch (error) {
      console.log('💥 Error fetching profile from API:', error);
      return false;
    }
  };

  const fetchProfileImage = async () => {
    try {
      // First try to fetch from API
      const apiSuccess = await fetchProfileFromAPI();
      
      if (!apiSuccess) {
        console.log('🗄 API failed, falling back to AsyncStorage...');
        
        // Fallback to AsyncStorage
        const image = await AsyncStorage.getItem('AuthImage');
        const name = await AsyncStorage.getItem('AuthName');
        
        console.log('📸 Raw profile image from storage:', image);
        console.log('👤 User name from storage:', name);
        
        // Check all possible storage keys for profile image
        const altImage = await AsyncStorage.getItem('profile_image');
        const userPic = await AsyncStorage.getItem('userPicture');
        console.log('🔍 Alternative image keys - profile_image:', altImage, 'userPicture:', userPic);
        
        // Use any available image source
        const availableImage = image || altImage || userPic;
        
        // Only set profileImage if it's not null, undefined, or empty string
        const cleanImage = availableImage && availableImage.trim() ? availableImage.trim() : null;
        setProfileImage(cleanImage);
        setUserName(name && name.trim() ? name.trim() : 'Guest User');
        
        console.log('📸 Processed profile image:', cleanImage);
        console.log('📸 Final image URL:', getImageUrl(cleanImage));
        
        // Test with a sample image URL if no image is found
        if (!cleanImage) {
          console.log('⚠️ No profile image found in storage, using fallback');
        }
      }
    } catch (error) {
      console.log('Error fetching profile data:', error);
      setProfileImage(null);
      setUserName('Guest User');
    }
  };

  useEffect(() => {
    if (homeReload) {
      // Force refresh when homeReload is triggered
      fetchAllData(true);
      setHomeReload(false);
    }
  }, [homeReload]);

  // Add screen focus listener
  useFocusEffect(
    useCallback(() => {
      setIsScreenFocused(true);
      console.log('🏠 Home screen is now focused');
      
      return () => {
        setIsScreenFocused(false);
        console.log('🚪 Home screen is now unfocused - stopping all videos');
      };
    }, [])
  );

  const waveAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Opacity animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.5, // Fade out to 50% opacity
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1, // Fade back to full opacity
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    ).start();

    // Wavy animation for the icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 500,
          easing: Easing.sin,
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.sin,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const rotateInterpolate = waveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '15deg'],
  });

  useFocusEffect(
    useCallback(() => {
      fetchProfileImage();
      // Resume videos when screen is focused
      console.log('🏠 Home screen focused - resuming videos');
      
      // Force refresh profile image on focus
      const refreshTimer = setTimeout(() => {
        fetchProfileImage();
      }, 1000);
      
      return () => {
        // Pause all videos when leaving the screen
        console.log('🚪 Home screen unfocused - pausing videos');
        clearTimeout(refreshTimer);
        // Clean up timers
        if (debounceTimer.current) {
          clearTimeout(debounceTimer.current);
        }
        
        if (slideAnimation) {
          Animated.timing(slideAnimation, {
            toValue: -300,
            duration: 300,
            useNativeDriver: true,
          }).start();
          setMenuVisible(false);
        }
      };
    }, []),
  );

  const fetchCategories = async (forceRefresh = false) => {
    // Check cache first
    if (!forceRefresh && isCacheValid(apiCache.categories) && apiCache.categories.data.length > 0) {
      setCategories(apiCache.categories.data);
      return;
    }

    // Prevent multiple simultaneous calls
    if (apiCache.categories.isLoading) {
      return;
    }

    setCacheLoading('categories', true);
    const result = await getCategories(navigation);
    if (result[0] === 200) {
      const categoriesWithActive = result[1].map(cat => ({ ...cat, isActive: false }));
      setCategories(categoriesWithActive);
      updateCache('categories', categoriesWithActive);
    } else {
      setCacheLoading('categories', false);
    }
  };

  const fetchBanners = async (forceRefresh = false) => {
    // Check cache first
    if (!forceRefresh && isCacheValid(apiCache.banners) && apiCache.banners.data.length > 0) {
      setBanners(apiCache.banners.data);
      return;
    }

    // Prevent multiple simultaneous calls
    if (apiCache.banners.isLoading) {
      return;
    }

    setCacheLoading('banners', true);
    try {
      const result = await getBanners(navigation);
      console.log('Banners API Status:', result[0]);
      console.log('Banners API Response:', JSON.stringify(result[1], null, 2));
      
      if (result[0] === 200) {
        let bannersData = [];
        
        // Handle different response structures
        if (result[1]) {
          // If response has banners property
          if (result[1].banners && Array.isArray(result[1].banners)) {
            console.log('Found banners in .banners property:', result[1].banners.length);
            bannersData = result[1].banners;
          } 
          // If response has data property
          else if (result[1].data && Array.isArray(result[1].data)) {
            console.log('Found banners in .data property:', result[1].data.length);
            bannersData = result[1].data;
          }
          // If response is directly an array
          else if (Array.isArray(result[1])) {
            console.log('Response is direct array:', result[1].length);
            bannersData = result[1];
          }
          // If response has results property
          else if (result[1].results && Array.isArray(result[1].results)) {
            console.log('Found banners in .results property:', result[1].results.length);
            bannersData = result[1].results;
          }
          else {
            console.log('Unknown banner response structure:', Object.keys(result[1]));
            bannersData = [];
          }
        }
        
        console.log('Final banners data:', bannersData.length, 'items');
        setBanners(bannersData);
        updateCache('banners', bannersData);
      } else {
        console.log('Banner API failed with status:', result[0]);
        console.log('Banner API error:', result[1]);
        setCacheLoading('banners', false);
      }
    } catch (error) {
      console.error('Banner fetch error:', error);
      setCacheLoading('banners', false);
    }
  };

  const fetchCompetitions = async (categoryId = '', forceRefresh = false) => {
    // Check cache first - only use cache if same category filter
    if (!forceRefresh && 
        isCacheValid(apiCache.competitions) && 
        apiCache.competitions.categoryFilter === categoryId &&
        (apiCache.competitions.data.active.length > 0 || apiCache.competitions.data.upcoming.length > 0)) {
      setActiveCompetitions(apiCache.competitions.data.active);
      setUpcomingCompetitions(apiCache.competitions.data.upcoming);
      return;
    }

    // Prevent multiple simultaneous calls for same category
    if (apiCache.competitions.isLoading && apiCache.competitions.categoryFilter === categoryId) {
      return;
    }

    setCacheLoading('competitions', true);
    const result = await getCompetitions(navigation, categoryId);
    console.log('Comps Data:', result);
    if (result[0] === 200) {
      const activeComps = result[1]['active'] || [];
      const upComingComps = result[1]['upcoming'] || [];
      
      setActiveCompetitions(activeComps);
      setUpcomingCompetitions(upComingComps);
      
      updateCache('competitions', {
        active: activeComps,
        upcoming: upComingComps
      }, categoryId);
    } else {
      setCacheLoading('competitions', false);
    }
  };

  const fetchTournaments = async (categoryId = '', forceRefresh = false) => {
    // Check cache first - only use cache if same category filter
    if (!forceRefresh && 
        isCacheValid(apiCache.tournaments) && 
        apiCache.tournaments.categoryFilter === categoryId &&
        apiCache.tournaments.data.length > 0) {
      setTournaments(apiCache.tournaments.data);
      return;
    }

    // Prevent multiple simultaneous calls for same category
    if (apiCache.tournaments.isLoading && apiCache.tournaments.categoryFilter === categoryId) {
      return;
    }

    setCacheLoading('tournaments', true);
    const result = await getTournaments(navigation, categoryId);
    if (result[0] === 200) {
      const tournamentsData = result[1] || [];
      setTournaments(tournamentsData);
      updateCache('tournaments', tournamentsData, categoryId);
    } else {
      setCacheLoading('tournaments', false);
    }
  };

  useEffect(() => {
    console.log('🏠 Home component mounted, fetching all data...');
    fetchAllData();
  }, []);

  const fetchAllData = async (forceRefresh = false) => {
    console.log('🔄 Starting fetchAllData, forceRefresh:', forceRefresh);
    setLoading(true);
    
    try {
      console.log('📡 Fetching categories and banners...');
      // Run non-dependent API calls in parallel for better performance
      await Promise.all([
        fetchCategories(forceRefresh),
        fetchBanners(forceRefresh)
      ]);
      
      console.log('🏆 Fetching competitions and tournaments...');
      // Run competitions and tournaments in parallel (they might depend on categories)
      await Promise.all([
        fetchCompetitions('', forceRefresh),
        fetchTournaments('', forceRefresh)
      ]);
      
      if (isInitialLoad) {
        console.log('✅ Initial load completed');
        setIsInitialLoad(false);
      }
    } catch (error) {
      console.error('❌ Error fetching data:', error);
    } finally {
      setLoading(false);
      console.log('🏁 fetchAllData completed');
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    // Force refresh - bypass cache
    await fetchAllData(true);
    setRefreshing(false);
  };

  const filterApply = async id => {
    const selectedCategory = categories.find(category => category.id === id);
    const newCategoryId = selectedCategory.isActive ? '' : id;
    
    // Update UI immediately for better UX
    const categoryUpdate = categories.map(category =>
      category.id === id
        ? {...category, isActive: !category.isActive}
        : {...category, isActive: false},
    );
    setCategories(categoryUpdate);
    const activeCategory = categoryUpdate.find(category => category.isActive);
    setCurrentCate(activeCategory ? activeCategory.id : null);
    
    // Check if we need to fetch data or can use cache
    const needsCompetitionsFetch = !isCacheValid(apiCache.competitions) || 
                                   apiCache.competitions.categoryFilter !== newCategoryId;
    const needsTournamentsFetch = !isCacheValid(apiCache.tournaments) || 
                                  apiCache.tournaments.categoryFilter !== newCategoryId;
    
    if (needsCompetitionsFetch || needsTournamentsFetch) {
      setLoading(true);
      
      try {
        const promises = [];
        if (needsCompetitionsFetch) {
          promises.push(fetchCompetitions(newCategoryId));
        } else {
          // Use cached data
          setActiveCompetitions(apiCache.competitions.data.active);
          setUpcomingCompetitions(apiCache.competitions.data.upcoming);
        }
        
        if (needsTournamentsFetch) {
          promises.push(fetchTournaments(newCategoryId));
        } else {
          // Use cached data
          setTournaments(apiCache.tournaments.data);
        }
        
        await Promise.all(promises);
      } catch (error) {
        console.error('Error applying filter:', error);
      } finally {
        setLoading(false);
      }
    }
  };


  // Cleanup effect for video timeout
  useEffect(() => {
    return () => {
      if (autoplayTimeoutRef.current) {
        clearTimeout(autoplayTimeoutRef.current);
        autoplayTimeoutRef.current = null;
      }
    };
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      const backAction = () => {
        if (backPressedOnce) {
          BackHandler.exitApp();
          return true;
        }
        setBackPressedOnce(true);
        ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);
        setTimeout(() => setBackPressedOnce(false), 2000);
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction,
      );

      return () => backHandler.remove();
    }, [backPressedOnce]),
  );

  const toggleMenu = () => {
    // Use InteractionManager to ensure smooth animations
    InteractionManager.runAfterInteractions(() => {
      if (menuVisible) {
        // Closing animation with smooth easing
        Animated.parallel([
          Animated.timing(slideAnimation, {
            toValue: -300,
            duration: 350,
            easing: Easing.bezier(0.4, 0.0, 0.2, 1), // Material Design easing
            useNativeDriver: true,
          }),
          Animated.timing(overlayOpacity, {
            toValue: 0,
            duration: 300,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
        ]).start(() => {
          setMenuVisible(false);
        });
      } else {
        // Opening animation with spring for natural feel
        setMenuVisible(true);
        Animated.parallel([
          Animated.spring(slideAnimation, {
            toValue: 0,
            tension: 100,
            friction: 8,
            useNativeDriver: true,
          }),
          Animated.timing(overlayOpacity, {
            toValue: 1,
            duration: 400,
            easing: Easing.bezier(0.0, 0.0, 0.2, 1), // Material Design easing
            useNativeDriver: true,
          }),
        ]).start();
      }
    });
  };

  // const renderBanner = ({ item }) => (
  //   <View style={styles.banner}>
  //     <Image source={{ uri: item?.banner_image && item?.banner_image?.includes('media') ? BASE_URL + item?.banner_image : item?.file_uri }} style={{ width: '100%', height: 170, borderRadius: 10 }} />
  //   </View>
  // );
  const BannerItem = React.memo(({item, play, index, activeIndex, onVideoDuration, onVideoProgress, onVideoEnd, onVideoStart}) => {
    const [isMuted, setIsMuted] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const [imageLoadError, setImageLoadError] = useState(false);
    const [videoLoadError, setVideoLoadError] = useState(false);
    const [manualControl, setManualControl] = useState(false); // Track manual control
    const scaleAnim = useRef(new Animated.Value(1)).current;
    
    // Only play if it's the active slide, screen is focused, and item should play
    const shouldPlay = play && index === activeIndex && isScreenFocused;

    useEffect(() => {
      Animated.timing(scaleAnim, {
        toValue: play ? 1 : 0.95,
        duration: 300,
        useNativeDriver: true,
      }).start();
      
      // Only auto-play if conditions are met and not manually controlled
      if (shouldPlay && isVideoBanner() && !manualControl) {
        setIsPlaying(true);
        console.log('▶️ Starting video playback for slide', index);
      } else if (!shouldPlay || !isVideoBanner()) {
        setIsPlaying(false);
        console.log('⏸️ Pausing video for slide', index);
      }
    }, [play, activeIndex, isScreenFocused, index, manualControl]);
    
    // Pause video when component unmounts
    useEffect(() => {
      return () => {
        console.log('🗑️ BannerItem unmounting, pausing video', index);
        setIsPlaying(false);
        setManualControl(false);
      };
    }, []);

    // Reset manual control when slide becomes inactive
    useEffect(() => {
      if (index !== activeIndex) {
        setManualControl(false);
        console.log('🔄 Resetting manual control for slide', index);
      }
    }, [activeIndex, index]);

    // Check if this is a video banner
    const isVideoBanner = () => {
      // Check various possible video indicators
      const hasVideoFile = item?.video_file || item?.video_url || item?.video;
      const mediaTypeIsVideo = item?.media_type === 'video';
      const typeIsVideo = item?.type === 'video';
      const hasVideoExtension = item?.file_uri && (
        item.file_uri.includes('.mp4') || 
        item.file_uri.includes('.mov') || 
        item.file_uri.includes('.avi') || 
        item.file_uri.includes('.webm')
      );
      const bannerImageHasVideo = item?.banner_image && (
        item.banner_image.includes('.mp4') || 
        item.banner_image.includes('.mov') || 
        item.banner_image.includes('.avi') || 
        item.banner_image.includes('.webm')
      );
      
      return hasVideoFile || mediaTypeIsVideo || typeIsVideo || hasVideoExtension || bannerImageHasVideo;
    };

    // Function to get video URL
    const getVideoUrl = () => {
      let videoUrl = '';
      
      if (item?.video_file) {
        videoUrl = item.video_file.includes('http') ? item.video_file : BASE_URL + (item.video_file.startsWith('/') ? item.video_file.slice(1) : item.video_file);
      } else if (item?.video_url) {
        videoUrl = item.video_url.includes('http') ? item.video_url : BASE_URL + (item.video_url.startsWith('/') ? item.video_url.slice(1) : item.video_url);
      } else if (item?.video) {
        videoUrl = item.video.includes('http') ? item.video : BASE_URL + (item.video.startsWith('/') ? item.video.slice(1) : item.video);
      } else if (item?.file_uri && item.file_uri.includes('.mp4')) {
        videoUrl = item.file_uri.includes('http') ? item.file_uri : BASE_URL + (item.file_uri.startsWith('/') ? item.file_uri.slice(1) : item.file_uri);
      } else if (item?.banner_image && item.banner_image.includes('.mp4')) {
        videoUrl = item.banner_image.includes('http') ? item.banner_image : BASE_URL + (item.banner_image.startsWith('/') ? item.banner_image.slice(1) : item.banner_image);
      }
      
      return videoUrl;
    };

    // Function to construct image URL
    const getImageUrl = () => {
      let imageUrl = '';
      
      if (item?.banner_image && !item.banner_image.includes('.mp4')) {
        if (item.banner_image.includes('media') || item.banner_image.startsWith('/media')) {
          imageUrl = BASE_URL + (item.banner_image.startsWith('/') ? item.banner_image.slice(1) : item.banner_image);
        } else if (item.banner_image.startsWith('http')) {
          imageUrl = item.banner_image;
        } else {
          imageUrl = BASE_URL + 'media/' + item.banner_image;
        }
      } else if (item?.file_uri && !item.file_uri.includes('.mp4')) {
        imageUrl = item.file_uri.startsWith('http') ? item.file_uri : BASE_URL + item.file_uri;
      } else if (item?.image) {
        imageUrl = item.image.startsWith('http') ? item.image : BASE_URL + item.image;
      }
      
      return imageUrl;
    };

    const handleImageError = (error) => {
      console.log('❌ Banner image load error:', error.nativeEvent.error);
      console.log('Failed image URL:', getImageUrl());
      setImageLoadError(true);
    };

    const handleImageLoad = () => {
      setImageLoadError(false);
    };

    const handleVideoError = (error) => {
      console.log('❌ Banner video load error:', error);
      console.log('Failed video URL:', getVideoUrl());
      setVideoLoadError(true);
    };

    const handleVideoLoad = () => {
      console.log('✅ Banner video loaded successfully - slide', index);
      setVideoLoadError(false);
    };

    return (
      <Animated.View style={[styles.banner, {
        transform: [{ scale: scaleAnim }]
      }]}>
        {isVideoBanner() ? (
          <View style={styles.bannerVideoContainer}>
            {!videoLoadError ? (
              <Video
                source={{
                  uri: getVideoUrl(),
                }}
                style={styles.bannerVideo}
                resizeMode="cover"
                muted={isMuted}
                repeat={true}
                paused={!isPlaying} // Use isPlaying state to control playback
                onLoad={(data) => {
                  handleVideoLoad();
                  if (onVideoDuration && data.duration && index === activeIndex) {
                    onVideoDuration(data.duration);
                    console.log('📏 Video duration set:', data.duration + 's', 'for slide', index);
                  }
                }}
                onError={handleVideoError}
                maxBitRate={2000000}
                ignoreSilentSwitch="ignore"
                playWhenInactive={false}
                playInBackground={false}
                poster={getImageUrl() || undefined}
                controls={false}
                disableFocus={true}
                automaticallyWaitsToMinimizeStalling={false}
                onLoadStart={() => {
                  if (onVideoStart && index === activeIndex) {
                    onVideoStart();
                  }
                }}
                onProgress={(data) => {
                  if (onVideoProgress && index === activeIndex) {
                    onVideoProgress(data.currentTime);
                  }
                  // Only log progress every 5 seconds and avoid logging at 0s repeatedly
                  if (data.currentTime > 0 && data.currentTime % 5 < 0.1) {
                    console.log('📊 Video progress:', Math.floor(data.currentTime) + 's', 'slide', index);
                  }
                }}
                onEnd={() => {
                  console.log('🏁 Video ended for slide', index);
                  // Reset manual control when video ends
                  setManualControl(false);
                  if (shouldPlay) {
                    setIsPlaying(true); // Restart if should be playing
                  }
                }}
                onBuffer={(data) => {
                  // Video buffering state
                }}
              />
            ) : (
              <View style={[styles.bannerVideo, styles.errorContainer]}>
                <Text style={styles.errorText}>Video failed to load</Text>
                <Text style={styles.errorUrl} numberOfLines={3}>{getVideoUrl()}</Text>
                {getImageUrl() && (
                  <Image
                    source={{ uri: getImageUrl() }}
                    style={styles.bannerImage}
                    onError={() => console.log('Fallback image also failed')}
                  />
                )}
              </View>
            )}
            
            {/* Video Controls */}
            <View style={styles.videoControlsContainer}>
              <TouchableOpacity
                style={styles.videoControlButton}
                onPress={() => setIsMuted(!isMuted)}
                activeOpacity={0.7}>
                <Icon
                  name={isMuted ? 'volume-mute' : 'volume-high'}
                  size={18}
                  color="white"
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.videoControlButton, {marginLeft: 10}]}
                onPress={() => {
                  const newPlayState = !isPlaying;
                  setIsPlaying(newPlayState);
                  setManualControl(true); // Mark as manually controlled
                  console.log(newPlayState ? '▶️ Manual play' : '⏸️ Manual pause', 'for slide', index);
                }}
                activeOpacity={0.7}>
                <Icon
                  name={isPlaying ? 'pause' : 'play'}
                  size={18}
                  color="white"
                />
              </TouchableOpacity>
            </View>
            
            {/* Video Indicator */}
            <View style={styles.videoIndicator}>
              <Icon name="videocam" size={16} color="white" />
              <Text style={styles.videoIndicatorText}>
                {!shouldAutoplay ? 'PLAYING' : 'VIDEO'}
              </Text>
            </View>
          </View>
        ) : (
          <View style={styles.bannerImageContainer}>
            {!imageLoadError ? (
              <Image
                source={{
                  uri: getImageUrl(),
                }}
                style={styles.bannerImage}
                onError={handleImageError}
                onLoad={handleImageLoad}
                defaultSource={require('./../../assets/images/logo.png')}
              />
            ) : (
              <View style={[styles.bannerImage, styles.errorContainer]}>
                <Text style={styles.errorText}>Image failed to load</Text>
                <Text style={styles.errorUrl} numberOfLines={2}>{getImageUrl()}</Text>
              </View>
            )}
            <View style={styles.bannerOverlay} />
          </View>
        )}
      </Animated.View>
    );
  });

  const renderBannerItem = useCallback(({item, index}) => (
    <BannerItem 
      item={item} 
      play={index === activeSlide} 
      index={index} 
      activeIndex={activeSlide}
      onVideoDuration={setVideoDuration}
      onVideoProgress={setVideoProgress}
      onVideoEnd={() => {
        // Sliding effect commented out for now
        // Clear timeout when video ends naturally
        // if (autoplayTimeoutRef.current) {
        //   clearTimeout(autoplayTimeoutRef.current);
        //   autoplayTimeoutRef.current = null;
        // }
        
        // Allow carousel to advance when video ends
        // setShouldAutoplay(true);
        console.log('🏁 Video ended - autoplay disabled for now');
      }}
      onVideoStart={() => {
        // Sliding effect commented out for now
        // setShouldAutoplay(false);
        
        // Clear any existing timeout
        // if (autoplayTimeoutRef.current) {
        //   clearTimeout(autoplayTimeoutRef.current);
        // }
        
        // Set a maximum timeout to resume autoplay (max 15 seconds per video)
        // autoplayTimeoutRef.current = setTimeout(() => {
        //   console.log('🕐 Video timeout reached, resuming carousel autoplay');
        //   setShouldAutoplay(true);
        // }, 15000); // 15 seconds maximum per video
        console.log('🎬 Video started - autoplay disabled for now');
      }}
    />
  ), [activeSlide]);  const viewCompetition = comp => {
    console.log('>>>>>>>>>>>>>>', comp);
    navigation.navigate('ViewComp', {
      compId: comp.id,
      compType: comp.competition_type,
    });
  };

  const renderCompetition = competition => {
    const getCompetitionImageUrl = () => {
      let imageUrl = '';
      
      if (competition?.banner_image) {
        if (competition.banner_image.includes('media') || competition.banner_image.startsWith('/media')) {
          imageUrl = BASE_URL + (competition.banner_image.startsWith('/') ? competition.banner_image.slice(1) : competition.banner_image);
        } else if (competition.banner_image.startsWith('http')) {
          imageUrl = competition.banner_image;
        } else {
          imageUrl = BASE_URL + 'media/' + competition.banner_image;
        }
      } else if (competition?.file_uri) {
        imageUrl = competition.file_uri.startsWith('http') ? competition.file_uri : BASE_URL + competition.file_uri;
      }
      
      return imageUrl;
    };

    return (
      <TouchableOpacity
        onPress={() => viewCompetition(competition)}
        key={competition.id}
        style={styles.upcomingCompetitionItem}
        activeOpacity={0.8}>
        <View style={styles.competitionCard}>
          <Image
            source={{
              uri: getCompetitionImageUrl(),
            }}
            style={styles.upcomingCompetitionImage}
            onError={(error) => {
              console.log('Competition image load error:', error.nativeEvent.error);
            }}
            onLoad={() => {
              // Competition image loaded successfully
            }}
            defaultSource={require('./../../assets/images/logo.png')}
          />
          
          {/* Overlay */}
          <View style={styles.competitionOverlay} />
          
          {/* Slots Badge */}
          <View style={styles.slotsContainer}>
            <Text style={styles.upcomingCompetitionSlots}>
              {competition.remaining_slots}/{competition.max_participants}
            </Text>
          </View>

          {/* Video Icon */}
          <View style={styles.videoIconContainer}>
            <View style={styles.videoIconBg}>
              <Icon name="videocam" size={15} color="#fff" />
            </View>
          </View>

          {/* Competition Details */}
          <View style={styles.upcomingCompetitionDetails}>
            <Text style={styles.upcomingCompetitionDate} numberOfLines={2}>
              {competition.registration_open_date}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  const navigateMenuOption = option => {
    toggleMenu();
    navigation.navigate(option);
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#B94EA0" translucent={false} />
      {menuVisible && (
        <Animated.View 
          style={[
            styles.overlay, 
            { opacity: overlayOpacity }
          ]}
        >
          <TouchableOpacity 
            style={styles.overlayTouchable} 
            onPress={toggleMenu} 
            activeOpacity={1} 
          />
        </Animated.View>
      )}
      
      {/* Enhanced Gradient Header */}
      <LinearGradient
        colors={['#B94EA0', '#764ba2']}
        style={styles.headerContainer}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
      >
        <View style={styles.menuProfile}>
          <TouchableOpacity style={styles.menuButton} onPress={toggleMenu}>
            <View style={styles.menuButtonCircle}>
              <Icon name={'menu'} size={24} color="#B94EA0" />
            </View>
          </TouchableOpacity>
          
          <View style={styles.spacer} />
          
          <TouchableOpacity
            style={styles.profileButton}
            onPress={() => navigation.navigate('Profile')}>
            <View style={styles.profileImageContainer}>
              <Image
                source={
                  getImageUrl(profileImage) 
                    ? {uri: getImageUrl(profileImage)} 
                    : require('./../../assets/images/dp.png')
                }
                style={styles.profilePicture}
                onError={() => {
                  console.log('❌ Header profile image failed to load:', getImageUrl(profileImage));
                  console.log('❌ Falling back to default image');
                }}
                onLoad={() => console.log('✅ Header profile image loaded successfully')}
              />
              <View style={styles.profileStatusIndicator} />
            </View>
          </TouchableOpacity>
        </View>
      </LinearGradient>

     <Animated.View style={[styles.menu, { transform: [{ translateX: slideAnimation }] }]}>
      {/* Enhanced Gradient Sidebar */}
      <LinearGradient
        colors={['#B94EA0', '#764ba2', '#667eea']}
        style={styles.menuGradient}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
      >
        {/* Enhanced Header with user profile */}
        <View style={styles.sidebarHeader}>
          <View style={styles.userProfileContainer}>
            <View style={styles.userProfileImageContainer}>
              <Image
                source={
                  getImageUrl(profileImage) 
                    ? {uri: getImageUrl(profileImage)} 
                    : require('./../../assets/images/dp.png')
                }
                style={styles.sidebarProfileImage}
                onError={() => {
                  console.log('❌ Sidebar profile image failed to load:', getImageUrl(profileImage));
                  console.log('❌ Falling back to default image');
                }}
                onLoad={() => console.log('✅ Sidebar profile image loaded successfully')}
              />
              <View style={styles.sidebarProfileBorder} />
              <View style={styles.sidebarProfileStatusIndicator} />
            </View>
            <Text style={styles.userName} numberOfLines={1} ellipsizeMode="tail">
              {userName}
            </Text>
          </View>
        </View>

        {/* Enhanced Menu Items */}
        <ScrollView 
          style={styles.menuContainer} 
          contentContainerStyle={styles.menuScrollContent}
          showsVerticalScrollIndicator={false}
          bounces={true}
        >
          <TouchableOpacity 
            style={styles.menuItemContainer} 
            onPress={() => navigateMenuOption('Wallet')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <Icon name="wallet-outline" size={20} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>My Wallet</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItemContainer} 
            onPress={() => navigateMenuOption('ReferralHistory')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <Icon name="people-outline" size={20} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>My Referrals</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItemContainer} 
            onPress={() => navigateMenuOption('PaymentHistory')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <Icon name="pricetag-outline" size={20} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>Payment History</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItemContainer} 
            onPress={() => navigateMenuOption('MyVideos')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <Icon name="videocam-outline" size={20} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>My Videos</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.menuItemContainer} 
            onPress={() => navigateMenuOption('ContactUs')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <Icon name="phone-portrait-outline" size={20} color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>Contact Us</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>
          
          <TouchableOpacity
            style={styles.menuItemContainer}
            onPress={() => navigateMenuOption('ContachDetails')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <QueryIcon width={20} height={20} fill="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>Query Status</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItemContainer}
            onPress={() => navigateMenuOption('PastEvents')}
            activeOpacity={0.7}>
            <View style={styles.menuIconWrapper}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.menuIconContainer}
              >
                <HistoryIcon name="history" width={20} height={20} fill="#fff"/>
              </LinearGradient>
            </View>
            <Text style={styles.menuItem}>Past Events</Text>
            <Icon name="chevron-forward" size={16} color="rgba(255,255,255,0.7)" style={styles.chevronIcon} />
          </TouchableOpacity>
        </ScrollView>
      </LinearGradient>
    </Animated.View>
      <ScrollView
        scrollEnabled={menuVisible ? false : true}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#B94EA0']}
          />
        }>
        {categories && categories.length > 0 && (
          <View style={styles.filtersWrapper}>
            <View style={styles.upcomingCompHead}>
              <Text style={styles.dataHeading}>Filters</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroller}>
              {categories.map((tag, index) => (
                <TouchableOpacity
                  onPress={() => debouncedFilterApply(tag.id)}
                  key={tag.id}
                  style={[
                    styles.filterTag,
                    {backgroundColor: tag.isActive ? '#B94EA0' : 'white'},
                  ]}>
                  <Text
                    style={[
                      styles.filterTagText,
                      {color: tag.isActive ? 'white' : '#B94EA0'},
                    ]}>
                    {tag.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}



        {!loading &&
          banners.length === 0 &&
          activeCompetitions.length === 0 &&
          upcomingCompetitions.length === 0 &&
          tournaments.length === 0 && (
            <View
              style={[
                styles.noData,
                {marginTop: categories.length === 0 && 400},
              ]}>
              <Text style={styles.noDataText}>No data!</Text>
            </View>
          )}

        {/* Enhanced Banner Carousel Section */}
        {banners && banners.length > 0 ? (
          <View style={styles.bannerWrapper}>
            <Carousel
              layout="default"
              ref={carouselRef}
              data={banners}
              renderItem={renderBannerItem}
              sliderWidth={sliderWidth}
              itemWidth={itemWidth}
              layoutCardOffset={0} // Remove card offset for better centering
              contentContainerCustomStyle={styles.carouselContent}
              activeSlideAlignment="center" // Ensure active slide is centered
              onSnapToItem={index => {
                setActiveSlide(index);
                
                // Sliding effect commented out for now
                // Clear any existing video timeout
                // if (autoplayTimeoutRef.current) {
                //   clearTimeout(autoplayTimeoutRef.current);
                //   autoplayTimeoutRef.current = null;
                // }
                
                // Reset video states when slide changes
                setVideoDuration(null);
                setVideoProgress(0);
                // setShouldAutoplay(true);
              }}
              keyExtractor={(item, index) => `banner-${index}-${item.title || item.id}`}
              // autoplay={shouldAutoplay}
              // autoplayDelay={500}
              // autoplayInterval={videoDuration ? Math.max(videoDuration * 1000, 6000) : 4000}
              autoplay={false}
              loop={true}
              enableMomentum={false}
              lockScrollWhileSnapping={true}
              scrollEnabled={true} // Re-enable manual scrolling
              inactiveSlideScale={0.9}
              inactiveSlideOpacity={0.7}
            />
            {banners.length > 1 && (
              <View style={styles.pagination}>
                {banners.map((_, index) => (
                  <Animated.View
                    key={index}
                    style={[
                      styles.dot,
                      activeSlide === index ? styles.activeDot : styles.inactiveDot,
                      {
                        transform: [{
                          scale: activeSlide === index ? 1.2 : 1
                        }]
                      }
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        ) : null}
        {activeCompetitions.length > 0 && (
          <View style={styles.upcomingCompetitionsWrapper}>
            <View style={styles.upcomingCompHead}>
              <Text style={styles.dataHeading}>Ongoing Competitions</Text>
              {activeCompetitions.length > 5 && (
                <Text
                  onPress={() => navigation.navigate('LiveComps')}
                  style={styles.upcomingMoreCompetition}>
                  See more...
                </Text>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.upcomingCompetitionScroller}>
              {activeCompetitions.slice(0, 10).map(renderCompetition)}
            </ScrollView>
          </View>
        )}

        {upcomingCompetitions.length > 0 && (
          <View style={[styles.upcomingCompetitionsWrapper, {marginTop: 10}]}>
            <View style={styles.upcomingCompHead}>
              <Text style={styles.dataHeading}>Upcoming Competitions</Text>
              {activeCompetitions.length > 5 && (
                <Text
                  onPress={() => navigation.navigate('UpcomingComps')}
                  style={styles.upcomingMoreCompetition}>
                  See more...
                </Text>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.upcomingCompetitionScroller}>
              {upcomingCompetitions.slice(0, 10).map(renderCompetition)}
            </ScrollView>
          </View>
        )}

        {tournaments.length > 0 && (
          <View style={styles.tournamentsWrapper}>
            <Text style={styles.dataHeading}>Mega Contests</Text>

            {tournaments.slice(0, 10).map((comp, index) => {
              const getTournamentImageUrl = () => {
                let imageUrl = '';
                
                if (comp?.banner_image) {
                  if (comp.banner_image.includes('media') || comp.banner_image.startsWith('/media')) {
                    imageUrl = BASE_URL + (comp.banner_image.startsWith('/') ? comp.banner_image.slice(1) : comp.banner_image);
                  } else if (comp.banner_image.startsWith('http')) {
                    imageUrl = comp.banner_image;
                  } else {
                    imageUrl = BASE_URL + 'media/' + comp.banner_image;
                  }
                } else if (comp?.file_uri) {
                  imageUrl = comp.file_uri.startsWith('http') ? comp.file_uri : BASE_URL + comp.file_uri;
                }
                
                return imageUrl;
              };

              return (
                <TouchableOpacity
                  onPress={() => viewCompetition(comp)}
                  key={index}
                  style={styles.tournaments}>
                  <View>
                    <Image
                      source={{
                        uri: getTournamentImageUrl(),
                      }}
                      style={styles.tournamentImage}
                      onError={(error) => {
                        console.log('Tournament image load error:', error.nativeEvent.error);
                      }}
                      onLoad={() => {
                        // Tournament image loaded successfully
                      }}
                      defaultSource={require('./../../assets/images/logo.png')}
                    />
                    <View style={styles.overlayDetails}>
                      <Text style={styles.tournamentNameText}>{comp.name}</Text>
                      <View style={styles.detailRow}>
                        <Text style={styles.overlayDetailText}>
                          Registration Start: {comp.registration_open_date}
                        </Text>
                        <Text style={styles.overlayDetailText}>
                          Registration End: {comp.registration_close_date}
                        </Text>
                      </View>
                      <View style={styles.detailRow}>
                        <Text style={styles.overlayDetailText}>
                          Total Slots: {comp.max_participants}
                        </Text>
                        <Text style={styles.overlayDetailText}>
                          Remaining Slots: {comp.remaining_slots}
                        </Text>
                      </View>
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}

            {tournaments.length > 5 && (
              <TouchableOpacity
                onPress={() =>
                  navigation.navigate('AllTournaments', {
                    categoryId: currentCate,
                  })
                }
                style={styles.activeCompsSeeMoreButton}>
                <Text style={styles.activeCompsSeeMoreButtonText}>
                  See more...
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}

      </ScrollView>

      <View style={styles.startbuttonview}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('StartedContests')} 
          style={{ zIndex: 1 }}
          activeOpacity={0.8} 
        >
          <Animated.View
            style={[
              styles.startedbutton,
              {
                opacity: opacityAnim,
                backgroundColor: '#B94EA0',
                transform: [{ 
                  rotate: rotateInterpolate 
                }, {
                  scale: opacityAnim.interpolate({
                    inputRange: [0.5, 1],
                    outputRange: [0.9, 1],
                  })
                }]
              },
            ]}
          >
            <Icon name="trophy-outline" size={32} color="#fff" />
          </Animated.View>
        </TouchableOpacity>
      </View>


      <Modal transparent={true} animationType="fade" visible={loading && isInitialLoad}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#B94EA0" />
          <Text style={styles.loadingText}>Loading content...</Text>
        </View>
      </Modal>
      
      {/* Smart loading indicators for specific sections */}
      {/* {(loadingStates.competitions || loadingStates.tournaments) && !isInitialLoad && (
        <View style={styles.smartLoaderContainer}>
          <ActivityIndicator size="small" color="#B94EA0" />
          <Text style={styles.smartLoadingText}>Updating content...</Text>
        </View>
      )} */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    position: 'relative',
  },
  scrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    zIndex: 1,
  },
  overlayTouchable: {
    flex: 1,
  },
  noData: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 50,
  },
  noDataText: {
    color: '#666',
    fontSize: 16,
    fontFamily: 'DMSans_400Regular',
  },
  
  // Enhanced Header Styles
  headerContainer: {
    // paddingTop: Platform.OS === 'ios' ? 50 : 30,
    paddingBottom: 5,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  menuProfile: {
    width: '100%',
    height: 50,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
  },
  menuButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuButtonCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  profileButton: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  spacer: {
    flex: 1,
  },
  profileImageContainer: {
    position: 'relative',
    width: 45,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profilePicture: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#fff',
    backgroundColor: '#f0f0f0',
  },
  profileStatusIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: '#fff',
  },

  menu: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '75%',
    bottom: 0,
    zIndex: 2,
    overflow: 'hidden',
    elevation: 16,
    shadowColor: '#000',
    shadowOffset: {width: 2, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 12,
    borderTopRightRadius: 25,
    borderBottomRightRadius: 25,
  },
  menuGradient: {
    flex: 1,
  },
  sidebarHeader: {
    paddingTop: 30,
    paddingBottom: 25,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  menuContainer: {
    flex: 1,
    paddingTop: 20,
    paddingHorizontal: 15,
  },
  menuScrollContent: {
    paddingBottom: Platform.OS === 'ios' ? 120 : 100,
    flexGrow: 1,
  },
  userProfileContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 0,
    width: '100%',
    paddingHorizontal: 10,
  },
  userProfileImageContainer: {
    position: 'relative',
    marginRight: 15,
  },
  sidebarProfileImage: {
    width: 55,
    height: 55,
    borderRadius: 27.5,
    borderWidth: 3,
    borderColor: '#fff',
    backgroundColor: '#f0f0f0',
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  sidebarProfileStatusIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 10,
    height: 10,
    borderRadius: 8,
    backgroundColor: '#4CAF50',
    borderWidth: 2,
    borderColor: '#fff',
  },
  sidebarProfileBorder: {
    position: 'absolute',
    width: 65,
    height: 65,
    borderRadius: 32.5,
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.3)',
    top: -5,
    left: -5,
  },
  userName: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
    textAlign: 'left',
    flex: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: {width: 0, height: 1},
    textShadowRadius: 2,
  },
  userSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 12,
    fontFamily: 'DMSans_400Regular',
    marginTop: 2,
    flex: 1,
  },
  menuItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 18,
    marginHorizontal: 5,
    marginVertical: 6,
    borderRadius: 15,
    backgroundColor: 'rgba(255, 255, 255, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  menuIconWrapper: {
    marginRight: 15,
  },
  menuIconContainer: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  menuItem: {
    color: '#fff',
    fontSize: 16,
    fontFamily: 'DMSans_600SemiBold',
    flex: 1,
    fontWeight: '500',
    textShadowColor: 'rgba(0, 0, 0, 0.2)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 1,
  },
  chevronIcon: {
    opacity: 0.7,
    marginLeft: 10,
  },

  // Enhanced Filter Styles
  filtersWrapper: {
    marginTop: 20,
    paddingHorizontal: 15,
    marginBottom: 5,
  },
  filterScroller: {
    flexDirection: 'row',
  },
  filterTag: {
    borderRadius: 20,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 4,
    height: 38,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#B94EA0',
    marginBottom: 10,
    elevation: 2,
    shadowColor: '#B94EA0',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  filterTagText: {
    fontSize: 13,
    fontFamily: 'DMSans_500Medium',
    fontWeight: '500',
  },

  // Enhanced Banner Styles
  bannerWrapper: {
    marginVertical: 8,
    alignItems: 'center', // Center the carousel
  },
  carouselContent: {
    paddingVertical: 10,
    alignItems: 'center', // Center carousel items
  },
  banner: {
    width: '100%',
    marginHorizontal: 0, // Remove horizontal margin to allow proper centering
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
    backgroundColor: '#000',
  },
  bannerImageContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
  },
  bannerImage: {
    width: '100%',
    height: 200,
    borderRadius: 15,
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  bannerVideoContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    borderRadius: 15,
    overflow: 'hidden',
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerVideo: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
    borderRadius: 15,
    backgroundColor: '#000',
  },
  errorContainer: {
    backgroundColor: '#f5f5f5',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  errorText: {
    color: '#666',
    fontSize: 14,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  errorUrl: {
    color: '#999',
    fontSize: 10,
    textAlign: 'center',
  },
  videoControlsContainer: {
    position: 'absolute',
    bottom: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10, // Ensure buttons are above video
  },
  videoControlButton: {
    backgroundColor: 'rgba(0, 0, 0, 0.9)',
    padding: 12,
    borderRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.5,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    minWidth: 44, // Ensure minimum touch target size
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoIndicator: {
    position: 'absolute',
    top: 15,
    left: 15,
    backgroundColor: 'rgba(185, 78, 160, 0.9)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 15,
  },
  videoIndicatorText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 5,
  },

  // Enhanced Pagination
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 15,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  activeDot: {
    backgroundColor: '#B94EA0',
    width: 24,
    borderRadius: 12,
  },
  inactiveDot: {
    backgroundColor: '#D3D3D3',
  },

  // Enhanced Competition Cards
  upcomingCompetitionsWrapper: {
    paddingHorizontal: 15,
    marginBottom: 20,
  },
  upcomingCompHead: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  upcomingMoreCompetition: {
    fontSize: 14,
    color: '#B94EA0',
    fontFamily: 'DMSans_500Medium',
    fontWeight: '500',
  },
  upcomingCompetitionScroller: {
    flexDirection: 'row',
  },
  upcomingCompetitionItem: {
    width: 120,
    marginHorizontal: 8,
  },
  competitionCard: {
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.2,
    shadowRadius: 6,
    backgroundColor: '#fff',
  },
  upcomingCompetitionImage: {
    width: '100%',
    height: 120,
    position: 'relative',
  },
  competitionOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 40,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  slotsContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
    backgroundColor: 'rgba(185, 78, 160, 0.9)',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  upcomingCompetitionSlots: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  videoIconContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  videoIconBg: {
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 15,
    padding: 6,
  },
  upcomingCompetitionDetails: {
    padding: 8,
    backgroundColor: '#fff',
  },
  upcomingCompetitionDate: {
    fontSize: 10,
    color: '#666',
    fontWeight: '500',
    textAlign: 'center',
    fontFamily: 'DMSans_400Regular',
  },

  // Data Heading
  dataHeading: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#000',
    fontFamily: 'DMSans_700Bold',
  },

  // Tournament Styles
  tournamentsWrapper: {
    paddingHorizontal: 20,
    marginTop: 15,
    marginBottom: 20,
  },
  tournaments: {
    marginBottom: 20,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  tournamentImage: {
    width: '100%',
    height: 200,
    resizeMode: 'cover',
  },
  overlayDetails: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    padding: 15,
  },
  tournamentNameText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
    fontFamily: 'DMSans_700Bold',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  overlayDetailText: {
    fontSize: 12,
    color: '#fff',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 5,
    fontFamily: 'DMSans_400Regular',
  },
  activeCompsSeeMoreButton: {
    marginTop: 15,
    paddingVertical: 15,
    alignItems: 'center',
    backgroundColor: '#B94EA0',
    borderRadius: 25,
    elevation: 4,
    shadowColor: '#B94EA0',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.3,
    shadowRadius: 4,
  },
  activeCompsSeeMoreButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },

  // Enhanced Loading
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#B94EA0',
    fontFamily: 'DMSans_500Medium',
  },
  smartLoaderContainer: {
    position: 'absolute',
    top: 80,
    right: 20,
    backgroundColor: 'rgba(185, 78, 160, 0.9)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 10,
    elevation: 5,
  },
  smartLoadingText: {
    marginLeft: 8,
    fontSize: 12,
    color: '#fff',
    fontFamily: 'DMSans_500Medium',
  },

  // Enhanced Floating Button
  startbuttonview: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 130 : 110, // Adjust for navigation bar
    right: 25,
    width: 80,
    height: 80,
    zIndex: 1000, // Ensure it's above other elements
  },
  startedbutton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 12,
    shadowColor: '#B94EA0',
    shadowOffset: {width: 0, height: 6},
    shadowOpacity: 0.4,
    shadowRadius: 12,
  },


});

export default Home;
