import React, { useState, useCallback, useEffect, useRef } from 'react';
import { 
  View, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator, 
  Dimensions, 
  ToastAndroid, 
  Text, 
  ScrollView, 
  Image, 
  Modal, 
  StatusBar,
  Animated,
  Easing,
  SafeAreaView 
} from 'react-native';
import Video from 'react-native-video';
import { launchImageLibrary, launchCamera } from 'react-native-image-picker';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { useFocusEffect } from '@react-navigation/native';
import { PermissionsAndroid, Platform } from 'react-native';
import { PERMISSIONS, request, RESULTS } from 'react-native-permissions';
import { Video as VideoCompressor } from 'react-native-compressor';


const VideoCreate = ({ route, navigation }) => {
    const { competition } = route.params;
    const [videoUri, setVideoUri] = useState(null);
    const [videoOptionsIsVisible, setVideoOptionsIsVisible] = useState(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [videoDimensions, setVideoDimensions] = useState({ width: '100%', height: 300 });
    const screenWidth = Dimensions.get('window').width;
    const [rulesAccepted, setRulesAccepted] = useState(false);

    // Animation references
    const slideAnim = useRef(new Animated.Value(50)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const buttonScaleAnim = useRef(new Animated.Value(1)).current;
    const [loading, setLoading] = useState(false);
    const [compressToUri, setCompressToUri] = useState(null);
    const rules = [
        'Your video should not exceed 5 minutes in length.',
        'Ensure your video is in MP4 format.',
        'Your video should not contain any offensive or copyrighted material.',
        'Maintain a resolution of at least 720p for better clarity.',
        'You can upload only one video per competition.',
        'Submit your video before the competition deadline.',
        'Ensure proper lighting and audio quality in your video.',
        'Your video must be your original work.',
        'Once submitted, you cannot modify your video.',
    ];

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

    const compressVideo = async (videoUri, width, height) => {
        setLoading(true);
        console.log('🔄 Starting video compression...');
        console.log('📹 Original video URI:', videoUri);
        
        try {
            // More comprehensive compression settings for phone camera videos
            const compressedVideoUri = await VideoCompressor.compress(videoUri, {
                compressionMethod: 'auto',
                maxSize: 1920, // Max resolution
                quality: 'medium', // Balance between quality and size
                bitrate: 1500000, // 1.5Mbps for good quality
                fps: 30, // Standard frame rate
                minimumFileSizeForCompress: 5, // Compress files larger than 5MB
            });
            
            console.log('✅ Video compression completed');
            console.log('📹 Compressed video URI:', compressedVideoUri);
            
            // Verify compressed video exists and is different
            if (compressedVideoUri && compressedVideoUri !== videoUri) {
                setVideoUri(compressedVideoUri);
                console.log('📹 Using compressed video');
                ToastAndroid.show('Video compressed successfully!', ToastAndroid.SHORT);
            } else {
                console.log('📹 Compression not needed or failed, using original');
                setVideoUri(videoUri);
                ToastAndroid.show('Video ready for upload!', ToastAndroid.SHORT);
            }
            
            adjustVideoDimensions(width, height);
            setIsPlaying(true);
            
        } catch (error) {
            console.error('❌ Video compression failed:', error);
            console.error('❌ Error message:', error.message);
            
            // Fallback to original video
            console.log('📹 Using original video due to compression failure');
            setVideoUri(videoUri);
            adjustVideoDimensions(width, height);
            setIsPlaying(true);
            
            ToastAndroid.show('Compression failed, but video is ready to upload', ToastAndroid.SHORT);
        } finally {
            setLoading(false);
            setCompressToUri(null);
        }
    };

    const requestCameraPermission = async () => {
        if (Platform.OS === 'android') {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.CAMERA,
                {
                    title: 'Camera Permission',
                    message: 'This app needs access to your camera to record videos.',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                }
            );
            return granted === PermissionsAndroid.RESULTS.GRANTED;
        } else {
            const result = await request(PERMISSIONS.IOS.CAMERA);
            return result === RESULTS.GRANTED;
        }
    };

    // useFocusEffect(
    //     useCallback(() => {
    //         return () => {
    //             setVideoUri(null);
    //             setVideoOptionsIsVisible(false);
    //             setIsPlaying(true);
    //         };
    //     }, [])
    // );

    useEffect(() => {
        setVideoUri(null);
        setVideoOptionsIsVisible(false);
        setIsPlaying(true);
    }, []);

    const recordVideo = async() => {
        const hasPermission = await requestCameraPermission();
        if (hasPermission){
            launchCamera(
                {
                    mediaType: 'video',
                    videoQuality: 'high',
                    durationLimit: 60,
                    saveToPhotos: true,
                },
                (response) => {
                    setVideoOptionsIsVisible(false);
                    if (response.assets && response.assets.length > 0) {
                        setVideoUri(response.assets[0].uri);
                        setIsPlaying(true);
                    }
                }
            );
        }
        else{
            ToastAndroid.show('Camera permission denied.', ToastAndroid.SHORT);
        }
    };

    const adjustVideoDimensions = (width, height) => {
        const screenFinalWidth = height > width ? 300 : screenWidth;
        const aspectRatio = width / height;

        setVideoDimensions({
            width: screenFinalWidth,
            height: screenFinalWidth / aspectRatio
        });
    };

    const selectVideo = () => {
        launchImageLibrary({ 
            mediaType: 'video',
            quality: 1,
            videoQuality: 'high',
            includeBase64: false,
            maxWidth: 1920,
            maxHeight: 1080,
            includeExtra: true, // Get additional metadata
            storageOptions: {
                skipBackup: true,
                path: 'images',
            }
        }, response => {
            setVideoOptionsIsVisible(false);
            
            console.log('📹 Video Selection Response:', response);
            
            if (response.didCancel) {
                console.log('User cancelled video selection');
                return;
            }
            
            if (response.errorMessage) {
                console.log('Video selection error:', response.errorMessage);
                ToastAndroid.show('Error selecting video: ' + response.errorMessage, ToastAndroid.SHORT);
                return;
            }
            
            if (response.assets && response.assets.length > 0) {
                const asset = response.assets[0];
                const { duration, uri, height, width, fileSize, type, fileName } = asset;
                
                console.log('📹 Selected Video Details:', {
                    fileSize: fileSize ? (fileSize/1024/1024).toFixed(2) + 'MB' : 'Unknown size',
                    duration: duration ? duration + 's' : 'Unknown duration',
                    dimensions: (width && height) ? width + 'x' + height : 'Unknown dimensions',
                    type: type || 'Unknown type',
                    fileName: fileName || 'Unknown filename',
                    uri: uri
                });

                // Validate video
                if (!uri) {
                    ToastAndroid.show('Invalid video file selected.', ToastAndroid.SHORT);
                    return;
                }

                // Check video format - be more lenient for camera videos
                if (type && !type.toLowerCase().includes('video')) {
                    ToastAndroid.show('Please select a valid video file.', ToastAndroid.SHORT);
                    return;
                }

                // Duration check - allow up to 5 minutes for phone camera videos
                if (duration && duration > 300) { // 5 minutes
                    ToastAndroid.show('Video must be less than 5 minutes long.', ToastAndroid.SHORT);
                    return;
                }

                // File size handling - be more flexible for camera videos
                if (fileSize) {
                    if (fileSize > 200 * 1024 * 1024) { // 200MB absolute limit
                        ToastAndroid.show('Video file is too large (>200MB). Please choose a smaller video or record a shorter one.', ToastAndroid.LONG);
                        return;
                    }

                    // Auto-compress large videos (common for phone cameras)
                    if (fileSize > 30 * 1024 * 1024) { // 30MB
                        console.log('📹 Large video detected, will compress during upload');
                        ToastAndroid.show('Large video detected. Will be compressed during upload for better performance.', ToastAndroid.LONG);
                        setCompressToUri(uri);
                        compressVideo(uri, width || 1080, height || 1920);
                        return;
                    }
                }

                // Set video for preview
                setVideoUri(uri);
                if (width && height) {
                    adjustVideoDimensions(width, height);
                } else {
                    // Default dimensions if not provided
                    setVideoDimensions({ width: screenWidth, height: 300 });
                }
                setIsPlaying(true);
                
                console.log('📹 Video ready for preview');
                ToastAndroid.show('Video loaded successfully!', ToastAndroid.SHORT);
            } else {
                console.log('No video assets found in response');
                ToastAndroid.show('No video selected.', ToastAndroid.SHORT);
            }
        });
    };

    const togglePlayPause = () => {
        setIsPlaying(!isPlaying);
    };

    const VideoPlayerComponent = ({ uri }) => (
        <Video
            source={{ uri }}
            style={styles.videoPlayer}
            resizeMode="contain"
            paused={!isPlaying}
            repeat
        />
    );

    const navigateToVideoEdit = () => {
        if (videoUri) {
            navigation.navigate('VideoEdit', { uri: videoUri, videoDimensions: videoDimensions, competition: competition });
        }
    };

    return (
        <SafeAreaView style={styles.safeArea}>
            <StatusBar 
                barStyle="light-content" 
                backgroundColor="#B94EA0" 
                translucent={false} 
            />
            
            {rulesAccepted ? (
                <LinearGradient
                    colors={videoUri ? ['#000', '#000'] : ['#f8f9fa', '#ffffff']}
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
                        {/* Enhanced Header with Gradient - Similar to ViewComp */}
                        <LinearGradient
                            colors={['#B94EA0', '#764ba2']}
                            style={styles.header}
                            start={{x: 0, y: 0}}
                            end={{x: 1, y: 1}}
                        >
                            <View style={styles.headerContent}>
                                <TouchableOpacity 
                                    onPress={() => animateButton(() => navigation.goBack())} 
                                    style={styles.backButton}
                                    activeOpacity={0.8}
                                >
                                    <View style={styles.backButtonCircle}>
                                        <Icon name="chevron-back" size={24} color="#B94EA0" />
                                    </View>
                                </TouchableOpacity>
                                <Text style={styles.title}>
                                    {videoUri ? 'Preview Video' : 'Upload Video'}
                                </Text>
                                <View style={styles.headerSpacer} />
                            </View>
                        </LinearGradient>

                        {videoUri ? (
                            <Animated.View style={[styles.videoContainer, { opacity: fadeAnim }]}>
                                <VideoPlayerComponent uri={videoUri} />
                                <LinearGradient
                                    colors={['transparent', 'rgba(0,0,0,0.8)']}
                                    style={styles.videoControlsOverlay}
                                >
                                    <View style={styles.videoControls}>
                                        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                            <TouchableOpacity
                                                style={styles.modernVideoControl}
                                                onPress={() => animateButton(() => setVideoUri(null))}
                                            >
                                                <Icon name='close' size={28} color="white" />
                                            </TouchableOpacity>
                                        </Animated.View>
        
                                        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                            <TouchableOpacity
                                                style={[styles.modernVideoControl, styles.playButton]}
                                                onPress={() => animateButton(togglePlayPause)}
                                            >
                                                <Icon name={isPlaying ? 'pause' : 'play'} size={32} color="white" />
                                            </TouchableOpacity>
                                        </Animated.View>
        
                                        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                            <TouchableOpacity
                                                style={styles.modernVideoControl}
                                                onPress={() => animateButton(navigateToVideoEdit)}
                                            >
                                                <Icon name='checkmark' size={28} color="white" />
                                            </TouchableOpacity>
                                        </Animated.View>
                                    </View>
                                </LinearGradient>
                            </Animated.View>
                        ) : (
                            <Animated.View style={[styles.uploadSection, { opacity: fadeAnim }]}>
                                {/* Competition Info Card */}
                                <LinearGradient
                                    colors={['#667eea', '#764ba2']}
                                    style={styles.competitionCard}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                >
                                    <View style={styles.competitionCardContent}>
                                        <Icon name="trophy" size={32} color="#fff" />
                                        <View style={styles.competitionInfo}>
                                            <Text style={styles.competitionTitle}>{competition?.name || 'Competition'}</Text>
                                            <Text style={styles.competitionSubtitle}>Upload your best video</Text>
                                        </View>
                                    </View>
                                </LinearGradient>

                                {/* Upload Options */}
                                <View style={styles.uploadOptions}>
                                    <Text style={styles.sectionTitle}>Choose Upload Method</Text>
                                    
                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity
                                            style={styles.modernUploadButton}
                                            onPress={() => animateButton(selectVideo)}
                                        >
                                            <LinearGradient
                                                colors={['#ff6b6b', '#ee5a24']}
                                                style={styles.uploadButtonGradient}
                                                start={{ x: 0, y: 0 }}
                                                end={{ x: 1, y: 1 }}
                                            >
                                                <Icon name="cloud-upload-outline" size={32} color="#fff" />
                                                <Text style={styles.uploadButtonText}>Upload Video</Text>
                                                <Text style={styles.uploadButtonSubtext}>Select from gallery</Text>
                                            </LinearGradient>
                                        </TouchableOpacity>
                                    </Animated.View>

                                    {/* Upload Tips */}
                                    <View style={styles.tipsCard}>
                                        <Text style={styles.tipsTitle}>Quick Tips</Text>
                                        <View style={styles.tipItem}>
                                            <Icon name="videocam" size={16} color="#667eea" />
                                            <Text style={styles.tipText}>Maximum 5 minutes duration</Text>
                                        </View>
                                        <View style={styles.tipItem}>
                                            <Icon name="image" size={16} color="#667eea" />
                                            <Text style={styles.tipText}>HD quality (720p+) recommended</Text>
                                        </View>
                                        <View style={styles.tipItem}>
                                            <Icon name="musical-notes" size={16} color="#667eea" />
                                            <Text style={styles.tipText}>Clear audio quality</Text>
                                        </View>
                                    </View>
                                </View>
                            </Animated.View>
                        )}

                        {/* Modern Loading Modal */}
                        <Modal transparent={true} animationType="fade" visible={loading}>
                            <View style={styles.modernLoaderContainer}>
                                <LinearGradient
                                    colors={['rgba(102, 126, 234, 0.9)', 'rgba(118, 75, 162, 0.9)']}
                                    style={styles.loaderCard}
                                >
                                    <ActivityIndicator size="large" color='#fff' />
                                    <Text style={styles.loaderText}>Processing Video...</Text>
                                </LinearGradient>
                            </View>
                        </Modal>
                    </Animated.View>
                </LinearGradient>
            ) : (
                <LinearGradient
                    colors={['#f8f9fa', '#ffffff']}
                    style={styles.rulesMainContainer}
                >
                    {/* Enhanced Header with Gradient - Similar to ViewComp */}
                    <LinearGradient
                        colors={['#B94EA0', '#764ba2']}
                        style={styles.header}
                        start={{x: 0, y: 0}}
                        end={{x: 1, y: 1}}
                    >
                        <View style={styles.headerContent}>
                            <TouchableOpacity 
                                onPress={() => animateButton(() => navigation.goBack())} 
                                style={styles.backButton}
                                activeOpacity={0.8}
                            >
                                <View style={styles.backButtonCircle}>
                                    <Icon name="chevron-back" size={24} color="#B94EA0" />
                                </View>
                            </TouchableOpacity>
                            <Text style={styles.title}>Competition Rules</Text>
                            <View style={styles.headerSpacer} />
                        </View>
                    </LinearGradient>

                    <Animated.ScrollView 
                        contentContainerStyle={styles.modernRulesContainer}
                        style={{ opacity: fadeAnim, transform: [{ translateY: slideAnim }] }}
                    >
                        {/* Rules Header Card */}
                        <LinearGradient
                            colors={['#667eea', '#764ba2']}
                            style={styles.rulesHeaderCard}
                            start={{ x: 0, y: 0 }}
                            end={{ x: 1, y: 1 }}
                        >
                            <Icon name="document-text" size={40} color="#fff" />
                            <Text style={styles.rulesHeaderTitle}>Upload Guidelines</Text>
                            <Text style={styles.rulesHeaderSubtitle}>Please read carefully before proceeding</Text>
                        </LinearGradient>

                        {/* Modern Rules List */}
                        <View style={styles.modernRulesList}>
                            {rules.map((rule, index) => (
                                <Animated.View 
                                    key={index} 
                                    style={[
                                        styles.modernRuleItem,
                                        { 
                                            opacity: fadeAnim,
                                            transform: [{ 
                                                translateY: Animated.add(slideAnim, new Animated.Value(index * 5))
                                            }]
                                        }
                                    ]}
                                >
                                    <LinearGradient
                                        colors={['#667eea', '#764ba2']}
                                        style={styles.ruleNumber}
                                    >
                                        <Text style={styles.ruleNumberText}>{index + 1}</Text>
                                    </LinearGradient>
                                    <Text style={styles.modernRuleText}>{rule}</Text>
                                </Animated.View>
                            ))}
                        </View>

                        {/* Agreement Button */}
                        <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                            <TouchableOpacity
                                style={styles.modernProceedButton}
                                onPress={() => animateButton(() => setRulesAccepted(true))}
                            >
                                <LinearGradient
                                    colors={['#ff6b6b', '#ee5a24']}
                                    style={styles.proceedButtonGradient}
                                    start={{ x: 0, y: 0 }}
                                    end={{ x: 1, y: 1 }}
                                >
                                    <Icon name="checkmark-circle" size={24} color="#fff" />
                                    <Text style={styles.modernProceedButtonText}>I Agree & Continue</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </Animated.View>
                    </Animated.ScrollView>
                </LinearGradient>
            )}
        </SafeAreaView>
    );
    
};

const styles = StyleSheet.create({
    safeArea: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    mainContainer: {
        flex: 1,
    },
    container: {
        flex: 1,
    },
    
    // Enhanced Header Styles - Similar to ViewComp
    header: {
        paddingBottom: 1,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
    },
    headerContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
        paddingVertical: 15,
    },
    backButton: {
        width: 45,
        height: 45,
        borderRadius: 22.5,
        justifyContent: 'center',
        alignItems: 'center',
    },
    backButtonCircle: {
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
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    headerSpacer: {
        width: 45,
    },

    // Video Container Styles
    videoContainer: {
        flex: 1,
        position: 'relative',
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#000',
        width: '100%',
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
    videoControlsOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 120,
        justifyContent: 'flex-end',
        paddingBottom: 30,
    },
    videoControls: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
        paddingHorizontal: 40,
    },
    modernVideoControl: {
        width: 56,
        height: 56,
        borderRadius: 28,
        backgroundColor: 'rgba(255, 255, 255, 0.2)',
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 8,
    },
    playButton: {
        width: 72,
        height: 72,
        borderRadius: 36,
        backgroundColor: 'rgba(255, 255, 255, 0.3)',
    },

    // Upload Section Styles
    uploadSection: {
        flex: 1,
        paddingHorizontal: 20,
    },
    competitionCard: {
        marginTop: 20,
        marginBottom: 30,
        borderRadius: 20,
        padding: 20,
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    competitionCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    competitionInfo: {
        marginLeft: 15,
        flex: 1,
    },
    competitionTitle: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
        marginBottom: 4,
    },
    competitionSubtitle: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
    },

    uploadOptions: {
        flex: 1,
    },
    sectionTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#333',
        marginBottom: 20,
        textAlign: 'center',
    },
    modernUploadButton: {
        marginBottom: 30,
        borderRadius: 20,
        overflow: 'hidden',
        shadowColor: '#ff6b6b',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    uploadButtonGradient: {
        paddingVertical: 25,
        paddingHorizontal: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    uploadButtonText: {
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
        marginTop: 8,
    },
    uploadButtonSubtext: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.8)',
        marginTop: 4,
    },

    // Tips Card Styles
    tipsCard: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginTop: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    tipsTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: '#333',
        marginBottom: 15,
    },
    tipItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    tipText: {
        fontSize: 14,
        color: '#666',
        marginLeft: 10,
        flex: 1,
    },

    // Modern Loading Styles
    modernLoaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
    },
    loaderCard: {
        paddingHorizontal: 40,
        paddingVertical: 30,
        borderRadius: 20,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loaderText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginTop: 15,
        textAlign: 'center',
    },

    // Rules Container Styles
    rulesMainContainer: {
        flex: 1,
    },
    modernRulesContainer: {
        padding: 20,
    },
    rulesHeaderCard: {
        borderRadius: 20,
        padding: 30,
        alignItems: 'center',
        marginBottom: 30,
        shadowColor: '#667eea',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    rulesHeaderTitle: {
        fontSize: 24,
        fontWeight: '700',
        color: '#fff',
        marginTop: 15,
        marginBottom: 8,
        textAlign: 'center',
    },
    rulesHeaderSubtitle: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
    },

    // Modern Rules List
    modernRulesList: {
        marginBottom: 30,
    },
    modernRuleItem: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 15,
        alignItems: 'flex-start',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.08,
        shadowRadius: 8,
        elevation: 3,
    },
    ruleNumber: {
        width: 32,
        height: 32,
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 15,
        marginTop: 2,
    },
    ruleNumberText: {
        fontSize: 14,
        fontWeight: '700',
        color: '#fff',
    },
    modernRuleText: {
        flex: 1,
        fontSize: 16,
        lineHeight: 24,
        color: '#333',
        fontWeight: '500',
    },

    // Modern Proceed Button
    modernProceedButton: {
        borderRadius: 20,
        overflow: 'hidden',
        marginBottom: 30,
        shadowColor: '#ff6b6b',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    proceedButtonGradient: {
        flexDirection: 'row',
        paddingVertical: 18,
        paddingHorizontal: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modernProceedButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
        marginLeft: 10,
    },

    // Legacy styles for video player compatibility
    pauseIconContainer: {
        position: 'absolute',
        top: '50%',
        left: '50%',
        transform: [{ translateX: -25 }, { translateY: -25 }],
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        borderRadius: 30,
        width: 50,
        height: 50,
    },
});

export default VideoCreate;
