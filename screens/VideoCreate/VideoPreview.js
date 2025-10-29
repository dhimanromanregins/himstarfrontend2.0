import React, { useEffect, useState, useContext, useRef, useCallback } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Modal, 
    ActivityIndicator, 
    ToastAndroid, 
    Dimensions, 
    StatusBar,
    Animated,
    Easing,
    SafeAreaView
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import { removeTempVideo, postCreate, saveTempParticipant } from '../../actions/ApiActions';
import { BASE_URL } from '../../actions/APIs';
import { MainContext } from '../../others/MyContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';


const VideoPreview = ({ route, navigation }) => {
    const { uri, videoDimensions, competition } = route.params;
    const [tempVideoDimensions, setTempVideoDimensions] = useState({ width: '100%', height: 300 });
    const [loading, setLoading] = useState(true);
    // Always prioritize temp_video path if available and not null, otherwise use passed uri
    const initialVideoUri = (competition?.temp_video && competition.temp_video !== 'null' && competition.temp_video.trim() !== '') 
        ? (competition.temp_video.startsWith('http') 
            ? competition.temp_video 
            : BASE_URL + competition.temp_video)
        : uri;
    const [videoUri, setVideoUri] = useState(initialVideoUri);
    const [isPlaying, setIsPlaying] = useState(true);
    const [videoError, setVideoError] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadStatus, setUploadStatus] = useState('');
    const { setHomeReload } = useContext(MainContext);
    const screenWidth = Dimensions.get('window').width;
    const videoRef = useRef(null);
    const progressTimeoutRef = useRef(null);
    const progressIntervalRef = useRef(null);

    // Animation references
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const buttonScaleAnim = useRef(new Animated.Value(1)).current;
    const controlsOpacityAnim = useRef(new Animated.Value(1)).current;
    const progressAnim = useRef(new Animated.Value(0)).current;

    // Progress simulation for fallback when server doesn't send progress
    const simulateProgress = (duration = 20000) => {
        let progress = 0;
        let stage = 'uploading';
        const baseIncrement = 2;
        
        console.log('📤 Starting progress simulation for', duration/1000, 'seconds');
        
        progressIntervalRef.current = setInterval(() => {
            // Variable speed based on stage
            let increment = baseIncrement;
            
            if (progress < 30) {
                // Initial upload - faster progress
                increment = Math.random() * 4 + 3; // 3-7%
                setUploadStatus('Uploading video...');
            } else if (progress < 70) {
                // Middle phase - slower
                increment = Math.random() * 3 + 1; // 1-4%
                setUploadStatus('Processing video...');
            } else if (progress < 95) {
                // Final phase - very slow
                increment = Math.random() * 1 + 0.5; // 0.5-1.5%
                setUploadStatus('Finalizing upload...');
            }
            
            progress += increment;
            
            if (progress >= 95) {
                progress = 95; // Stop at 95% until real completion
                setUploadStatus('Almost done...');
                if (progressIntervalRef.current) {
                    clearInterval(progressIntervalRef.current);
                    progressIntervalRef.current = null;
                }
                return;
            }
            
            setUploadProgress(Math.round(progress));
            Animated.timing(progressAnim, {
                toValue: progress,
                duration: 300,
                useNativeDriver: false,
            }).start();
        }, duration / 30); // Update 30 times during the duration
    };

    const stopProgressSimulation = () => {
        if (progressIntervalRef.current) {
            clearInterval(progressIntervalRef.current);
            progressIntervalRef.current = null;
        }
        if (progressTimeoutRef.current) {
            clearTimeout(progressTimeoutRef.current);
            progressTimeoutRef.current = null;
        }
    };

    // Cleanup on unmount
    useEffect(() => {
        return () => {
            stopProgressSimulation();
        };
    }, []);

    // Debug logging
    useEffect(() => {
        console.log('🎬 VideoPreview initialized with:');
        console.log('📹 Passed URI:', uri);
        console.log('🎯 Competition temp_video:', competition?.temp_video);
        console.log('� Competition temp_video type:', typeof competition?.temp_video);
        console.log('🎯 Is temp_video null?:', competition?.temp_video === null);
        console.log('🎯 Is temp_video "null"?:', competition?.temp_video === 'null');
        console.log('�🎬 Final Video URI:', videoUri);
        console.log('📐 Video Dimensions:', videoDimensions);

        console.log('🏆 Competition:', competition?.name || competition?.id);
        
        // Additional validation
        if (videoUri && videoUri.includes('/null')) {
            console.log('❌ WARNING: Video URI contains null - fallback needed');
            console.log('🔄 Falling back to passed URI:', uri);
            setVideoUri(uri);
        }
    }, []);

    // Animation effects
    useEffect(() => {
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 800,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
            Animated.timing(scaleAnim, {
                toValue: 1,
                duration: 800,
                easing: Easing.out(Easing.cubic),
                useNativeDriver: true,
            }),
        ]).start();
    }, []);

    // Pause video when screen loses focus (e.g., navigating to Payment page)
    useFocusEffect(
        useCallback(() => {
            console.log('🎯 VideoPreview screen focused - resuming video');
            // Resume video when screen is focused (if it was playing before)
            // We don't auto-resume here to avoid unexpected behavior
            
            return () => {
                console.log('🚪 VideoPreview screen unfocused - pausing video');
                // Pause video when leaving the screen to prevent background audio
                setIsPlaying(false);
            };
        }, [])
    );

    const animateButton = (callback) => {
        Animated.sequence([
            Animated.timing(buttonScaleAnim, {
                toValue: 0.95,
                duration: 100,
                useNativeDriver: true,
            }),
            Animated.timing(buttonScaleAnim, {
                toValue: 1,
                duration: 100,
                useNativeDriver: true,
            }),
        ]).start(callback);
    };

    const toggleControlsVisibility = () => {
        Animated.timing(controlsOpacityAnim, {
            toValue: controlsOpacityAnim._value === 1 ? 0 : 1,
            duration: 300,
            useNativeDriver: true,
        }).start();
    };

    const adjustVideoDimensions = (data) => {
        console.log('📐 Adjusting video dimensions:', data.naturalSize);
        const { width, height } = data.naturalSize;
        
        if (!width || !height) {
            console.log('⚠️ Invalid video dimensions, using defaults');
            setTempVideoDimensions({
                width: screenWidth,
                height: 300
            });
            setLoading(false);
            return;
        }
        
        const screenFinalWidth = height > width ? 300 : screenWidth;
        const aspectRatio = width / height;
        const finalDimensions = {
            width: screenFinalWidth,
            height: screenFinalWidth / aspectRatio
        };
        
        console.log('✅ Final video dimensions:', finalDimensions);
        setTempVideoDimensions(finalDimensions);
        setLoading(false);
    };



    useEffect(() => {
        console.log('VideoPrev Screen - Final video URI:', videoUri);
        console.log('🔄 Competition temp_video:', competition?.temp_video);
        
        // Check if temp_video exists and is not null/empty
        const hasValidTempVideo = competition?.temp_video && 
                                 competition.temp_video !== 'null' && 
                                 competition.temp_video.trim() !== '';
        
        if (hasValidTempVideo){
            console.log('⚡ Using existing temp_video - no processing needed');
            setLoading(false);
            return;
        }
        else {
            console.log('🚀 No temp video - setting loading to false immediately');
            setLoading(false);
        }
    }, []);

    const togglePlayPause = () => {
        setIsPlaying(!isPlaying);
    };

    const compRegister = async () => {
        const email = await AsyncStorage.getItem('AuthEmail');
        const name = await AsyncStorage.getItem('AuthName');
        const phone = await AsyncStorage.getItem('AuthPhone');
        const reg_id = await AsyncStorage.getItem('RegAuthId');
        console.log(email, name, phone, reg_id);
        try{
            if (!email || !name || !phone || !reg_id) {
                ToastAndroid.show('Please update your profile before competetion register.', ToastAndroid.SHORT);
                // Pause video before navigating
                setIsPlaying(false);
                navigation.navigate('Profile');
                return;
            };
            // Pause video before navigating to payment
            setIsPlaying(false);
            navigation.navigate('Payment', { competition: competition, amount: String(competition.price), firstName: name, email: email, phone: phone, reg_id: String(reg_id) });
        }
        catch(err){
            console.log('Error: ', err);
            ToastAndroid.show('Something went wrong, please try again.', ToastAndroid.SHORT);
        }
    };

    const participantUpdate = async () => {
        setLoading(true);
        setUploadStatus('Finalizing registration...');
        
        const formData = new FormData();
        formData.append('competition', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
        const result = await postCreate(navigation, formData);
        if (result[0] === 200){
            setUploadStatus('Registration complete!');
            ToastAndroid.show('Competition registration completed successfully.', ToastAndroid.SHORT);
            setHomeReload(true);
            // Pause video before navigating
            setIsPlaying(false);
            navigation.navigate('ViewComp', { compId: competition.id, compType: competition?.competition?.competition_type });
        }
        else{
            let errorMsg;
            if (typeof (result[1]) === 'object') {
                const firstKey = Object.keys(result[1])[0];
                errorMsg = result[1][firstKey];
            }
            else {
                errorMsg = result[1];
            }
            ToastAndroid.show(errorMsg, ToastAndroid.SHORT);
        }
        setLoading(false);
    }

    const uploadVideo = async () => {
        setIsPlaying(false);
        setLoading(true);
        setIsUploading(true);
        setUploadProgress(0);
        setUploadStatus('Preparing video for upload...');
        
        // Check if temp_video exists and is not null/empty, otherwise use original uri
        const hasValidTempVideo = competition?.temp_video && 
                                 competition.temp_video !== 'null' && 
                                 competition.temp_video.trim() !== '';
        const uploadUri = hasValidTempVideo ? videoUri : uri;
        
        console.log('📤 Starting video upload...');
        console.log('📹 Upload URI:', uploadUri);
        console.log('🏆 Competition ID:', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
        
        // Validate URI before upload
        if (!uploadUri) {
            console.error('❌ No valid video URI for upload');
            ToastAndroid.show('No video to upload. Please select a video first.', ToastAndroid.SHORT);
            setLoading(false);
            setIsUploading(false);
            return;
        }
        
        const formData = new FormData();
        
        // Handle different video formats from phone cameras
        let videoName = 'video.mp4';
        let videoType = 'video/mp4';
        
        // Try to detect video type from URI
        if (uploadUri.toLowerCase().includes('.mov')) {
            videoType = 'video/quicktime';
            videoName = 'video.mov';
        } else if (uploadUri.toLowerCase().includes('.avi')) {
            videoType = 'video/avi';
            videoName = 'video.avi';
        } else if (uploadUri.toLowerCase().includes('.3gp')) {
            videoType = 'video/3gpp';
            videoName = 'video.3gp';
        }
        
        formData.append('video', {
            uri: uploadUri,
            type: videoType,
            name: videoName,
        });
        formData.append('competition', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
        
        console.log('📤 FormData prepared:', {
            videoType,
            videoName,
            competitionId: competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id
        });
        
        setUploadStatus('Uploading video...');
        
        // Start progress simulation as fallback
        let hasReceivedProgress = false;
        progressTimeoutRef.current = setTimeout(() => {
            if (!hasReceivedProgress) {
                console.log('📤 No progress received, starting simulation');
                simulateProgress(20000); // 20 second simulation for larger videos
            }
        }, 3000); // Wait 3 seconds before starting simulation
        
        const result = await saveTempParticipant(navigation, formData, (progress) => {
            hasReceivedProgress = true;
            stopProgressSimulation(); // Stop simulation when real progress comes
            console.log('📤 Video upload progress received:', progress + '%');
            setUploadProgress(progress);
            setUploadStatus(`Uploading video... ${progress}%`);
            // Animate progress bar
            Animated.timing(progressAnim, {
                toValue: progress,
                duration: 200,
                useNativeDriver: false,
            }).start();
        });
        
        console.log('📤 Upload Results: ', result);
        
        // Stop any progress simulation
        stopProgressSimulation();
        
        if (result[0] === 200 || result[0] === 201){
            console.log('✅ Video upload successful!');
            
            // Ensure 100% is shown for at least 1 second
            setUploadProgress(100);
            Animated.timing(progressAnim, {
                toValue: 100,
                duration: 200,
                useNativeDriver: false,
            }).start();
            setUploadStatus('Upload complete!');
            
            // Wait a moment before proceeding
            await new Promise(resolve => setTimeout(resolve, 1500));
            
            if (competition?.is_paid){
                await participantUpdate();
                return;
            }
            await compRegister();
        }
        else{
            console.log('❌ Video upload failed with status:', result[0]);
            console.log('❌ Error message:', result[1]);
            
            stopProgressSimulation(); // Stop simulation on error
            
            // Show specific error message or generic fallback
            const errorMessage = typeof result[1] === 'string' ? result[1] : 'Upload failed. Please check your video file and try again.';
            ToastAndroid.show(errorMessage, ToastAndroid.LONG);
            
            // Pause video before navigating back on error
            setIsPlaying(false);
            
            // Don't immediately go back - let user try again
            console.log('❌ Upload failed, staying on page for retry');
        }
        setLoading(false);
        setIsUploading(false);
        stopProgressSimulation(); // Ensure simulation is stopped
        
        // Reset progress after a delay
        setTimeout(() => {
            setUploadProgress(0);
            progressAnim.setValue(0);
        }, 500);
    };

    const backToVideoEdit = async()=>{
        setIsPlaying(false);
        // Check if temp_video exists and is not null/empty
        const hasValidTempVideo = competition?.temp_video && 
                                 competition.temp_video !== 'null' && 
                                 competition.temp_video.trim() !== '';
                                 
        if (hasValidTempVideo){
            setLoading(true);
            const result = await removeTempVideo(navigation, {competition_id: competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id});
            if (result[0] === 200){
                navigation.navigate('ViewComp', {compId: competition.id});
            }
            else{
                ToastAndroid.show('Something went wrong!, please try again!', ToastAndroid.SHORT);
            };
            setLoading(false);
        }
        else{
            navigation.goBack();
        };
    };

    const handleVideoError = (error) => {
        console.log('❌ Video load error:', error);
        console.log('🔗 Failed video URI:', videoUri);
        
        // If current videoUri failed and it's different from the passed uri, try the passed uri as fallback
        if (videoUri !== uri && uri) {
            console.log('🔄 Trying fallback URI:', uri);
            setVideoUri(uri);
            return; // Don't set error yet, let it try the fallback
        }
        
        setVideoError(true);
        setLoading(false);
        ToastAndroid.show('Video failed to load. Please try again.', ToastAndroid.SHORT);
    };

    const handleVideoLoad = (data) => {
        console.log('✅ Video loaded successfully:', data);
        console.log('🔗 Video URI:', videoUri);
        console.log('🎯 Competition temp_video:', competition?.temp_video);
        console.log('🎬 Video includes BASE_URL:', videoUri.includes(BASE_URL));
        
        setVideoError(false);
        
        // Always set loading to false when video loads successfully
        // Check if temp_video exists and is not null/empty
        const hasValidTempVideo = competition?.temp_video && 
                                 competition.temp_video !== 'null' && 
                                 competition.temp_video.trim() !== '';
                                 
        if (hasValidTempVideo) {
            console.log('📱 Valid temp video - adjusting dimensions');
            adjustVideoDimensions(data);
        } else {
            console.log('🎯 Regular video - stopping loading');
            setLoading(false);
        }
    };

    // Add timeout fallback to prevent infinite loading
    useEffect(() => {
        const loadingTimeout = setTimeout(() => {
            if (loading) {
                console.log('⏰ Loading timeout reached - forcing loading to false');
                setLoading(false);
            }
        }, 10000); // 10 second timeout
        
        return () => clearTimeout(loadingTimeout);
    }, [loading]);

    const handleVideoLoadStart = () => {
        console.log('🔄 Video load started for:', videoUri);
    };

    const handleVideoProgress = (data) => {
        // Only log progress every few seconds to avoid spam
        if (data.currentTime % 2 < 0.1) {
            console.log('📊 Video progress:', Math.floor(data.currentTime) + 's');
        }
    };

    const handleEnd = ()=> {
        console.log('🏁 Video ended');
        setIsPlaying(false);
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar 
                barStyle="light-content" 
                backgroundColor="transparent" 
                translucent 
            />
            
            <LinearGradient
                colors={['#000', '#1a1a1a']}
                style={styles.mainContainer}
            >
                <Animated.View 
                    style={[
                        styles.container,
                        { 
                            opacity: fadeAnim,
                            transform: [{ translateY: slideAnim }, { scale: scaleAnim }]
                        }
                    ]}
                >
                    {/* Modern Header with Info */}
                    <Animated.View style={[styles.modernHeader, { opacity: controlsOpacityAnim }]}>
                        <TouchableOpacity 
                            onPress={() => animateButton(() => {
                                setIsPlaying(false);
                                navigation.goBack();
                            })} 
                            style={styles.modernBackButton}
                        >
                            <Icon name="chevron-back" size={24} color="#fff" />
                        </TouchableOpacity>
                        
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerTitle}>Preview Video</Text>
                            <Text style={styles.headerSubtitle}>
                                {competition?.name || competition?.competition?.name || 'Competition'}
                            </Text>
                        </View>

                        <TouchableOpacity 
                            onPress={toggleControlsVisibility}
                            style={styles.controlsToggle}
                        >
                            <Icon name="options-outline" size={24} color="#fff" />
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Video Container with Modern Design */}
                    <TouchableOpacity 
                        style={styles.videoTouchArea}
                        onPress={toggleControlsVisibility}
                        activeOpacity={1}
                    >
                        <View style={styles.modernVideoContainer}>
                            {videoUri && !videoError ? (
                                <>
                                    <Video
                                        ref={videoRef}
                                        source={{ uri: videoUri }}
                                        style={styles.videoPlayer}
                                        resizeMode="contain"
                                        paused={!isPlaying}
                                        muted={loading}
                                        onEnd={handleEnd}
                                        onLoad={handleVideoLoad}
                                        onError={handleVideoError}
                                        onLoadStart={handleVideoLoadStart}
                                        onProgress={handleVideoProgress}
                                        onReadyForDisplay={() => {
                                            console.log('🔴 Video ready for display - stopping loading');
                                            setLoading(false);
                                        }}
                                        controls={false}
                                        repeat={false}
                                        playInBackground={false}
                                        playWhenInactive={false}
                                        ignoreSilentSwitch="ignore"
                                    />
                                    
                                    {/* Video Overlay Gradient */}
                                    <LinearGradient
                                        colors={['transparent', 'rgba(0,0,0,0.3)', 'transparent']}
                                        style={styles.videoOverlay}
                                        pointerEvents="none"
                                    />
                                </>
                            ) : videoError ? (
                                <Animated.View style={[styles.errorContainer, { opacity: fadeAnim }]}>
                                    <LinearGradient
                                        colors={['#ff6b6b', '#ee5a24']}
                                        style={styles.errorIconContainer}
                                    >
                                        <Icon name="alert-circle" size={40} color="#fff" />
                                    </LinearGradient>
                                    <Text style={styles.errorText}>Video failed to load</Text>
                                    <Text style={styles.errorSubText}>
                                        {videoUri?.substring(0, 50)}...
                                    </Text>
                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity 
                                            style={styles.modernRetryButton}
                                            onPress={() => animateButton(() => {
                                                setVideoError(false);
                                                setLoading(true);
                                            })}
                                        >
                                            <LinearGradient
                                                colors={['#667eea', '#764ba2']}
                                                style={styles.retryButtonGradient}
                                            >
                                                <Icon name="refresh" size={20} color="#fff" />
                                                <Text style={styles.retryText}>Retry</Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>
                                </Animated.View>
                            ) : (
                                <Animated.View style={[styles.loadingContainer, { opacity: fadeAnim }]}>
                                    <LinearGradient
                                        colors={['#667eea', '#764ba2']}
                                        style={styles.loadingIconContainer}
                                    >
                                        <ActivityIndicator size="large" color="#fff" />
                                    </LinearGradient>
                                    <Text style={styles.loadingText}>Processing Video...</Text>
                                    <Text style={styles.loadingSubText}>
                                        {videoUri?.substring(0, 50)}...
                                    </Text>
                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity 
                                            style={styles.modernRetryButton}
                                            onPress={() => animateButton(() => {
                                                console.log('🔄 Manual retry - resetting states');
                                                setLoading(false);
                                                setVideoError(false);
                                            })}
                                        >
                                            <LinearGradient
                                                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                                                style={styles.retryButtonGradient}
                                            >
                                                <Icon name="play-skip-forward" size={20} color="#fff" />
                                                <Text style={styles.retryText}>Skip Loading</Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>
                                </Animated.View>
                            )}
                        </View>
                    </TouchableOpacity>

                    {/* Modern Play/Pause Control */}
                    {!loading && (
                        <Animated.View 
                            style={[
                                styles.centerControls,
                                { 
                                    opacity: controlsOpacityAnim,
                                    transform: [{ scale: buttonScaleAnim }]
                                }
                            ]}
                        >
                            <TouchableOpacity 
                                onPress={() => animateButton(togglePlayPause)}
                                style={styles.modernPlayButton}
                                activeOpacity={0.8}
                            >
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
                                    style={styles.playButtonGradient}
                                >
                                    <Icon 
                                        name={isPlaying ? 'pause' : 'play'} 
                                        size={48} 
                                        color="#fff" 
                                        style={!isPlaying ? { marginLeft: 4 } : {}}
                                    />
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>
                    )}

                    {/* Modern Navigation Bar */}
                    <Animated.View 
                        style={[
                            styles.modernNavigationBar,
                            { 
                                opacity: controlsOpacityAnim,
                                transform: [{ translateY: Animated.multiply(controlsOpacityAnim, -10) }]
                            }
                        ]}
                    >
                        <LinearGradient
                            colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.6)']}
                            style={styles.navigationGradient}
                        >
                            <View style={styles.navigationContent}>
                                {/* Competition Info */}
                                <View style={styles.competitionInfo}>
                                    <Icon name="trophy" size={20} color="#ffd700" />
                                    <Text style={styles.competitionName} numberOfLines={1}>
                                        {competition?.name || competition?.competition?.name || 'Competition'}
                                    </Text>
                                </View>

                                {/* Action Buttons */}
                                <View style={styles.actionButtons}>
                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity 
                                            style={styles.modernActionButton}
                                            onPress={() => animateButton(backToVideoEdit)}
                                        >
                                            <LinearGradient
                                                colors={['rgba(128,128,128,0.9)', 'rgba(96,96,96,0.9)']}
                                                style={styles.actionButtonGradient}
                                            >
                                                <Icon name="chevron-back" size={20} color="#fff" />
                                                <Text style={styles.actionButtonText}>
                                                    {!competition?.temp_video ? 'Back' : 'Change'}
                                                </Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>

                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity 
                                            style={styles.modernActionButton}
                                            onPress={() => animateButton(uploadVideo)}
                                        >
                                            <LinearGradient
                                                colors={['#ff6b6b', '#ee5a24']}
                                                style={styles.actionButtonGradient}
                                            >
                                                <Icon name="checkmark" size={20} color="#fff" />
                                                <Text style={styles.actionButtonText}>Done</Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>
                                </View>
                            </View>
                        </LinearGradient>
                    </Animated.View>

                    {/* Modern Loading Modal with Progress */}
                    <Modal transparent={true} animationType="fade" visible={loading || isUploading}>
                        <View style={styles.modernLoaderContainer}>
                            <LinearGradient
                                colors={['rgba(102, 126, 234, 0.95)', 'rgba(118, 75, 162, 0.95)']}
                                style={styles.modernLoaderCard}
                            >
                                {isUploading ? (
                                    <>
                                        {/* Upload Progress Circle */}
                                        <View style={styles.progressContainer}>
                                            <View style={styles.progressCircle}>
                                                <Text style={styles.progressText}>{uploadProgress}%</Text>
                                            </View>
                                        </View>
                                        
                                        {/* Progress Bar */}
                                        <View style={styles.progressBarContainer}>
                                            <View style={styles.progressBarBackground}>
                                                <Animated.View 
                                                    style={[
                                                        styles.progressBarFill,
                                                        { 
                                                            width: progressAnim.interpolate({
                                                                inputRange: [0, 100],
                                                                outputRange: ['0%', '100%'],
                                                                extrapolate: 'clamp',
                                                            })
                                                        }
                                                    ]} 
                                                />
                                            </View>
                                        </View>
                                        
                                        <Text style={styles.modernLoaderText}>
                                            {uploadStatus || 'Uploading...'}
                                        </Text>
                                        <Text style={styles.modernLoaderSubtext}>
                                            {uploadProgress < 100 ? 'Please don\'t close the app' : 'Almost done!'}
                                        </Text>
                                    </>
                                ) : (
                                    <>
                                        <ActivityIndicator size="large" color='#fff' />
                                        <Text style={styles.modernLoaderText}>
                                            {'Processing Video...'}
                                        </Text>
                                        <Text style={styles.modernLoaderSubtext}>Please wait a moment</Text>
                                    </>
                                )}
                            </LinearGradient>
                        </View>
                    </Modal>
                </Animated.View>
            </LinearGradient>
        </SafeAreaView>
    )
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#000',
    },
    mainContainer: {
        flex: 1,
    },
    container: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Modern Header Styles
    modernHeader: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 15,
        paddingTop: 50,
        zIndex: 10,
        backgroundColor: 'rgba(0,0,0,0.3)',
    },
    modernBackButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    headerInfo: {
        flex: 1,
        marginLeft: 15,
    },
    headerTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 2,
    },
    headerSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
    },
    controlsToggle: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
    },

    // Video Container Styles
    videoTouchArea: {
        flex: 1,
        width: '100%',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 0,
        paddingVertical: 0,
    },
    modernVideoContainer: {
        width: '100%',
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        position: 'relative',
        margin: 0,
        padding: 0,
    },
    videoPlayer: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        width: '100%',
        height: '100%',
        backgroundColor: 'transparent',
    },
    videoOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
    },

    // Error Container Styles
    errorContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30,
        minHeight: 300,
    },
    errorIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#ff6b6b',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    errorText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
    },
    errorSubText: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 14,
        marginBottom: 25,
        textAlign: 'center',
        paddingHorizontal: 20,
    },

    // Loading Container Styles
    loadingContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 30,
        minHeight: 300,
    },
    loadingIconContainer: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 20,
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    loadingText: {
        color: '#fff',
        fontSize: 20,
        fontWeight: '600',
        marginBottom: 8,
        textAlign: 'center',
    },
    loadingSubText: {
        color: 'rgba(255, 255, 255, 0.6)',
        fontSize: 14,
        marginBottom: 25,
        textAlign: 'center',
        paddingHorizontal: 20,
    },

    // Modern Retry Button
    modernRetryButton: {
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    retryButtonGradient: {
        flexDirection: 'row',
        paddingVertical: 12,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    retryText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
    },

    // Center Play Button
    centerControls: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modernPlayButton: {
        borderRadius: 50,
        overflow: 'hidden',
    },
    playButtonGradient: {
        width: 100,
        height: 100,
        borderRadius: 50,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.3)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.4,
        shadowRadius: 16,
        elevation: 10,
    },

    // Modern Navigation Bar
    modernNavigationBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        paddingBottom: 30,
    },
    navigationGradient: {
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    navigationContent: {
        flexDirection: 'column',
        gap: 20,
    },
    competitionInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    competitionName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginLeft: 8,
        flex: 1,
        textAlign: 'center',
    },

    // Action Buttons
    actionButtons: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        gap: 20,
    },
    modernActionButton: {
        flex: 1,
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    actionButtonGradient: {
        flexDirection: 'row',
        paddingVertical: 16,
        paddingHorizontal: 24,
        alignItems: 'center',
        justifyContent: 'center',
    },
    actionButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
        marginLeft: 8,
        textAlign: 'center',
    },

    // Modern Loading Modal
    modernLoaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
    },
    modernLoaderCard: {
        paddingHorizontal: 40,
        paddingVertical: 30,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
        marginHorizontal: 40,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
        elevation: 12,
        minWidth: 280,
    },
    modernLoaderText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
        marginTop: 20,
        textAlign: 'center',
    },
    modernLoaderSubtext: {
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: 14,
        marginTop: 8,
        textAlign: 'center',
    },

    // Upload Progress Styles
    progressContainer: {
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 20,
    },
    progressCircle: {
        width: 80,
        height: 80,
        borderRadius: 40,
        borderWidth: 4,
        borderColor: 'rgba(255, 255, 255, 0.3)',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        shadowColor: '#4CAF50',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    progressText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    progressBarContainer: {
        width: '100%',
        marginBottom: 10,
    },
    progressBarBackground: {
        height: 8,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        borderRadius: 4,
        overflow: 'hidden',
    },
    progressBarFill: {
        height: '100%',
        backgroundColor: '#4CAF50',
        borderRadius: 4,
        shadowColor: '#4CAF50',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.5,
        shadowRadius: 4,
        elevation: 4,
    },
});

export default VideoPreview;
