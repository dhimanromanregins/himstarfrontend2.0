import React, { useEffect, useRef, useState } from 'react';
import { 
    View, 
    Text, 
    StyleSheet, 
    TouchableOpacity, 
    Modal, 
    TextInput, 
    FlatList, 
    ActivityIndicator, 
    Image, 
    Alert,
    StatusBar,
    Animated,
    Easing,
    SafeAreaView,
    Dimensions,
    ToastAndroid
} from 'react-native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import { searchMusic } from '../../actions/ApiActions';
import Sound from 'react-native-sound';


const MusicModal = ({ visible, onClose, handleTrackSelectWithVideo }) => {
    const [currentTrack, setCurrentTrack] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [loading, setLoading] = useState(true);
    const [sound, setSound] = useState(null);
    const [query, setQuery] = useState('');
    const [musicData, setMusicData] = useState([]);

    // Animation references for modal
    const slideAnim = useRef(new Animated.Value(Dimensions.get('window').height)).current;
    const fadeAnim = useRef(new Animated.Value(0)).current;

    const getMusics = async (query = null) => {
        let result;
        if (query && query.length > 2) {
            result = await searchMusic(query);
        } else {
            result = await searchMusic();
        }
        if (result) {
            setMusicData(result);
        }
        setLoading(false);
    };

    useEffect(() => {
        getMusics();
        if (visible) {
            Animated.parallel([
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 300,
                    easing: Easing.out(Easing.cubic),
                    useNativeDriver: true,
                }),
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 300,
                    useNativeDriver: true,
                }),
            ]).start();
        }
    }, [visible]);

    useEffect(() => {
        getMusics(query);
    }, [query]);

    useEffect(() => {
        if (currentTrack) {
            if (sound) {
                sound.release();
            }

            const track = new Sound(currentTrack.preview, null, (error) => {
                if (error) {
                    console.log('Failed to load the track', error);
                    return;
                }
                setSound(track);
                if (isPlaying) {
                    track.play();
                }
            });
        }

        return () => {
            if (sound) {
                sound.release();
            }
        };
    }, [currentTrack, isPlaying]);

    const handlePlayPause = () => {
        if (sound) {
            if (isPlaying) {
                sound.pause();
            } else {
                sound.play();
            }
            setIsPlaying(!isPlaying);
        }
    };

    const handleTrackSelect = (item) => {
        if (currentTrack?.id === item.id) {
            handlePlayPause();
        } else {
            if (sound) {
                sound.pause();
                sound.release();
            }

            setCurrentTrack(item);
            setIsPlaying(true);
        }
    };

    const selectMusic = async(music)=>{
        setMusicData([]);
        handlePlayPause();
        handleTrackSelectWithVideo(music);
    };

    return (
        <Modal visible={visible} transparent={true}>
            <Animated.View style={[styles.modernModalOverlay, { opacity: fadeAnim }]}>
                <Animated.View 
                    style={[
                        styles.modernModalContainer,
                        { transform: [{ translateY: slideAnim }] }
                    ]}
                >
                    <LinearGradient
                        colors={['#1a1a2e', '#16213e']}
                        style={styles.modalGradient}
                    >
                        {/* Modern Modal Header */}
                        <View style={styles.modernModalHeader}>
                            <TouchableOpacity 
                                style={styles.modernCloseButton} 
                                onPress={onClose}
                            >
                                <Icon name="close" size={24} color="#fff" />
                            </TouchableOpacity>
                            <Text style={styles.modernModalTitle}>Add Music</Text>
                            <View style={styles.headerSpacer} />
                        </View>

                        {/* Modern Search Bar */}
                        <View style={styles.searchContainer}>
                            <LinearGradient
                                colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                                style={styles.searchBarContainer}
                            >
                                <Icon name="search" size={20} color="rgba(255,255,255,0.6)" />
                                <TextInput
                                    style={styles.modernSearchBar}
                                    placeholder="Search for a song..."
                                    placeholderTextColor="rgba(255,255,255,0.6)"
                                    value={query}
                                    onChangeText={setQuery}
                                />
                            </LinearGradient>
                        </View>

                        {/* Music List */}
                        <View style={styles.musicListContainer}>
                            {loading ? (
                                <View style={styles.modernLoader}>
                                    <LinearGradient
                                        colors={['#667eea', '#764ba2']}
                                        style={styles.loaderIconContainer}
                                    >
                                        <ActivityIndicator size="large" color="#fff" />
                                    </LinearGradient>
                                    <Text style={styles.loaderText}>Finding music...</Text>
                                </View>
                            ) : (
                                <FlatList
                                    data={musicData}
                                    keyExtractor={(item) => item.id.toString()}
                                    showsVerticalScrollIndicator={false}
                                    renderItem={({ item, index }) => (
                                        <Animated.View 
                                            style={[
                                                styles.modernMusicRow,
                                                { 
                                                    opacity: fadeAnim,
                                                    transform: [{ 
                                                        translateY: Animated.multiply(fadeAnim, new Animated.Value(-20 + index * 2))
                                                    }]
                                                }
                                            ]}
                                        >
                                            <LinearGradient
                                                colors={['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.04)']}
                                                style={styles.musicRowGradient}
                                            >
                                                <View style={styles.albumImageContainer}>
                                                    <Image 
                                                        source={{ uri: item.album.cover }} 
                                                        style={styles.modernMusicImage} 
                                                    />
                                                    <LinearGradient
                                                        colors={['transparent', 'rgba(0,0,0,0.3)']}
                                                        style={styles.imageOverlay}
                                                    />
                                                </View>
                                                
                                                <TouchableOpacity 
                                                    style={styles.modernMusicInfo} 
                                                    onPress={() => selectMusic(item)}
                                                >
                                                    <Text style={styles.modernMusicName} numberOfLines={1}>
                                                        {item.title}
                                                    </Text>
                                                    <Text style={styles.modernSingerName} numberOfLines={1}>
                                                        {item.artist.name}
                                                    </Text>
                                                </TouchableOpacity>

                                                <TouchableOpacity
                                                    style={styles.modernPlayButton}
                                                    onPress={() => handleTrackSelect(item)}
                                                >
                                                    <LinearGradient
                                                        colors={currentTrack?.id === item.id && isPlaying 
                                                            ? ['#ff6b6b', '#ee5a24'] 
                                                            : ['#667eea', '#764ba2']
                                                        }
                                                        style={styles.playButtonGradient}
                                                    >
                                                        <Icon
                                                            name={currentTrack?.id === item.id && isPlaying ? 'pause' : 'play'}
                                                            size={20}
                                                            color="#fff"
                                                        />
                                                    </LinearGradient>
                                                </TouchableOpacity>
                                            </LinearGradient>
                                        </Animated.View>
                                    )}
                                />
                            )}
                        </View>
                    </LinearGradient>
                </Animated.View>
            </Animated.View>
        </Modal>
    );
};


const VideoEdit = ({ route, navigation }) => {
    // Defensive extraction of route params to avoid crashes when params are missing
    const uri = route?.params?.uri ?? null;
    const rawVideoDimensions = route?.params?.videoDimensions ?? { width: '100%', height: 300 };
    
    // Validate and sanitize video dimensions
    const videoDimensions = {
        width: rawVideoDimensions?.width || '100%',
        height: rawVideoDimensions?.height || 300
    };
    
    const competition = route?.params?.competition ?? null;

    const [isMusicModalVisible, setIsMusicModalVisible] = useState(false);
    const [isMuted, setIsMuted] = useState(false);
    const [isPlaying, setIsPlaying] = useState(true);
    const [videoUri, setVideoUri] = useState(uri);
    const [soundWithVideo, setSoundWithVideo] = useState(null);
    const [music, setMusic] = useState(null);
    const videoRef = useRef(null);

    // Animation references
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(30)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const buttonScaleAnim = useRef(new Animated.Value(1)).current;
    const controlsOpacityAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
        console.log('VideoEdit Screen', videoUri);
        
        // Initialize animations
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

    const toggleControlsVisibility = () => {
        Animated.timing(controlsOpacityAnim, {
            toValue: controlsOpacityAnim._value === 1 ? 0.3 : 1,
            duration: 300,
            useNativeDriver: true,
        }).start();
    };

    const togglePlayPause = () => {
        try {
            setIsPlaying(!isPlaying);
            if(soundWithVideo && !isPlaying){
                soundWithVideo.play();
            }
            if(soundWithVideo && isPlaying){
                soundWithVideo.pause();
            }
        } catch (error) {
            console.error('Error toggling play/pause:', error);
            // Fallback - just toggle the state without sound
            setIsPlaying(!isPlaying);
        }
    };

    const openMusicModal = () => {
        if(soundWithVideo){
            soundWithVideo.pause();
        };
        setIsPlaying(false);
        setIsMusicModalVisible(true);
    };

    const closeMusciModal = () => {
        setIsMusicModalVisible(false);
    };

    const handleTrackSelectWithVideo = (item) => {
        try {
            setIsMusicModalVisible(false);
            setMusic(item);
            
            // Validate item and preview URL
            if (!item || !item.preview) {
                Alert.alert('Error', 'Invalid audio track selected');
                return;
            }
            
            const track = new Sound(item.preview, null, (error) => {
                if (error) {
                    console.error('Failed to load the track:', error);
                    Alert.alert('Audio Error', 'Unable to load selected track');
                    return;
                }
                setSoundWithVideo(track);
                try {
                    track.play();
                    setIsPlaying(true);
                    if (videoRef.current) {
                        videoRef.current.seek(0);
                    }
                } catch (playError) {
                    console.error('Error playing track:', playError);
                }
            });
            
            if(soundWithVideo){
                try {
                    soundWithVideo.pause();
                } catch (pauseError) {
                    console.error('Error pausing previous track:', pauseError);
                }
            }
        } catch (error) {
            console.error('Error in handleTrackSelectWithVideo:', error);
            Alert.alert('Error', 'Unable to select audio track');
        }
    };

    const handleVideoEnd = () => {
        try {
            if (soundWithVideo) {
                soundWithVideo.setCurrentTime(0);
                soundWithVideo.play();
            }
            // Reset video to beginning if no sound
            if (videoRef.current) {
                videoRef.current.seek(0);
            }
        } catch (error) {
            console.error('Error handling video end:', error);
        }
    };

    const navigateVideoPreview = async()=>{
        try {
            setIsPlaying(false);
            if (soundWithVideo) {
                soundWithVideo.pause();
            }

            // Validate required data before navigation
            if (!videoUri) {
                ToastAndroid.show('No video available to preview', ToastAndroid.SHORT);
                return;
            }

            if (!videoDimensions) {
                console.warn('Missing videoDimensions, using defaults');
            }

            // Ensure we have valid competition data
            if (!competition) {
                ToastAndroid.show('Competition information is missing', ToastAndroid.SHORT);
                return;
            }

            navigation.navigate('VideoPreview', { 
                uri: videoUri, 
                videoDimensions: videoDimensions || { width: '100%', height: 300 },
                competition: competition 
            });
        } catch (error) {
            console.error('Navigation error:', error);
            ToastAndroid.show('Unable to preview video at this time', ToastAndroid.SHORT);
        }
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
                    {/* Modern Header */}
                    <Animated.View style={[styles.modernHeader, { opacity: controlsOpacityAnim }]}>
                        <TouchableOpacity 
                            onPress={() => animateButton(() => navigation.goBack())} 
                            style={styles.modernBackButton}
                        >
                            <Icon name="chevron-back" size={24} color="#fff" />
                        </TouchableOpacity>
                        
                        <View style={styles.headerInfo}>
                            <Text style={styles.headerTitle}>Edit Video</Text>
                            <Text style={styles.headerSubtitle}>
                                {competition?.name || competition?.competition?.name || 'Add music and effects'}
                            </Text>
                        </View>

                        <TouchableOpacity 
                            onPress={toggleControlsVisibility}
                            style={styles.controlsToggle}
                        >
                            <Icon name="options-outline" size={24} color="#fff" />
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Video Container with Touch Area */}
                    <TouchableOpacity 
                        style={styles.videoTouchArea}
                        onPress={toggleControlsVisibility}
                        activeOpacity={1}
                    >
                        <View style={[styles.modernVideoContainer, videoDimensions]}>
                            {videoUri && typeof videoUri === 'string' && videoUri.trim() !== '' ? (
                                <>
                                    <Video
                                        ref={videoRef}
                                        source={{ uri: videoUri }}
                                        style={videoDimensions}
                                        resizeMode="cover"
                                        paused={!isPlaying}
                                        muted={soundWithVideo ? true : isMuted}
                                        repeat={true}
                                        onEnd={() => soundWithVideo ? handleVideoEnd() : null}
                                        onError={(error) => {
                                            console.error('Video playback error:', error);
                                            Alert.alert('Video Error', 'Unable to play video. Please try again.');
                                        }}
                                        onLoad={(data) => {
                                            console.log('Video loaded successfully:', data);
                                        }}
                                        onLoadStart={() => {
                                            console.log('Video loading started');
                                        }}
                                        onBuffer={(data) => {
                                            console.log('Video buffering:', data.isBuffering);
                                        }}
                                        playWhenInactive={false}
                                        playInBackground={false}
                                        ignoreSilentSwitch="ignore"
                                    />
                                    
                                    {/* Video Overlay */}
                                    <LinearGradient
                                        colors={['transparent', 'rgba(0,0,0,0.2)', 'transparent']}
                                        style={styles.videoOverlay}
                                        pointerEvents="none"
                                    />
                                </>
                            ) : (
                                <View style={styles.videoPlaceholder}>
                                    <Icon name="videocam-outline" size={64} color="rgba(255,255,255,0.3)" />
                                    <Text style={styles.placeholderText}>Video Player</Text>
                                </View>
                            )}
                        </View>
                    </TouchableOpacity>

                    {/* Modern Control Bar */}
                    <Animated.View 
                        style={[
                            styles.modernControlBar,
                            { 
                                opacity: controlsOpacityAnim,
                                transform: [{ translateY: Animated.multiply(controlsOpacityAnim, -10) }]
                            }
                        ]}
                    >
                        <LinearGradient
                            colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.6)']}
                            style={styles.controlBarGradient}
                        >
                            <View style={styles.controlsContainer}>
                                {/* Play/Pause Control */}
                                <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                    <TouchableOpacity 
                                        style={styles.modernPlayControl}
                                        onPress={() => animateButton(togglePlayPause)}
                                    >
                                        <LinearGradient
                                            colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
                                            style={styles.playControlGradient}
                                        >
                                            <Icon 
                                                name={isPlaying ? 'pause' : 'play'} 
                                                size={32} 
                                                color="#fff"
                                                style={!isPlaying ? { marginLeft: 3 } : {}}
                                            />
                                        </LinearGradient>
                                    </TouchableOpacity>
                                </Animated.View>

                                {/* Volume Control */}
                                {!soundWithVideo && (
                                    <Animated.View style={{ transform: [{ scale: buttonScaleAnim }] }}>
                                        <TouchableOpacity 
                                            style={styles.modernControlButton}
                                            onPress={() => animateButton(() => setIsMuted(!isMuted))}
                                        >
                                            <LinearGradient
                                                colors={isMuted ? ['#6c757d', '#495057'] : ['#28a745', '#20c997']}
                                                style={styles.controlButtonGradient}
                                            >
                                                <Icon 
                                                    name={isMuted ? 'volume-mute-outline' : 'volume-high-outline'} 
                                                    size={24} 
                                                    color="#fff" 
                                                />
                                            </LinearGradient>
                                            <Text style={styles.controlLabel}>
                                                {isMuted ? 'Muted' : 'Audio'}
                                            </Text>
                                        </TouchableOpacity>
                                    </Animated.View>
                                )}
                            </View>
                        </LinearGradient>
                    </Animated.View>

                    {/* Modern Next Button */}
                    <Animated.View 
                        style={[
                            styles.modernNavigationContainer,
                            { 
                                opacity: controlsOpacityAnim,
                                transform: [{ scale: buttonScaleAnim }]
                            }
                        ]}
                    >
                        <TouchableOpacity 
                            style={styles.modernNextButton} 
                            onPress={() => animateButton(navigateVideoPreview)}
                        >
                            <LinearGradient
                                colors={['#ff6b6b', '#ee5a24']}
                                style={styles.nextButtonGradient}
                                start={{ x: 0, y: 0 }}
                                end={{ x: 1, y: 1 }}
                            >
                                <Text style={styles.modernNextButtonText}>Next</Text>
                                <Icon name="chevron-forward" size={20} color="#fff" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>

                    {/* Music Modal */}
                    {isMusicModalVisible && (
                        <MusicModal 
                            visible={isMusicModalVisible} 
                            onClose={closeMusciModal} 
                            handleTrackSelectWithVideo={handleTrackSelectWithVideo} 
                        />
                    )}
                </Animated.View>
            </LinearGradient>
        </SafeAreaView>
    );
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
    },
    modernVideoContainer: {
        width: '100%',
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#1a1a1a',
        position: 'relative',
    },
    videoOverlay: {
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        pointerEvents: 'none',
    },
    videoPlaceholder: {
        justifyContent: 'center',
        alignItems: 'center',
        flex: 1,
    },
    placeholderText: {
        color: 'rgba(255, 255, 255, 0.5)',
        fontSize: 16,
        marginTop: 10,
    },



    // Modern Control Bar
    modernControlBar: {
        position: 'absolute',
        bottom: 100,
        left: 0,
        right: 0,
    },
    controlBarGradient: {
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    controlsContainer: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 60,
    },
    modernControlButton: {
        alignItems: 'center',
    },
    controlButtonGradient: {
        width: 56,
        height: 56,
        borderRadius: 28,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
    controlLabel: {
        color: '#fff',
        fontSize: 12,
        fontWeight: '600',
        marginTop: 8,
        textAlign: 'center',
    },
    modernPlayControl: {
        alignItems: 'center',
    },
    playControlGradient: {
        width: 72,
        height: 72,
        borderRadius: 36,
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

    // Modern Navigation
    modernNavigationContainer: {
        position: 'absolute',
        bottom: 30,
        left: 20,
        right: 20,
    },
    modernNextButton: {
        borderRadius: 25,
        overflow: 'hidden',
        shadowColor: '#ff6b6b',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
    },
    nextButtonGradient: {
        flexDirection: 'row',
        paddingVertical: 16,
        paddingHorizontal: 32,
        alignItems: 'center',
        justifyContent: 'center',
    },
    modernNextButtonText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#fff',
        marginRight: 8,
    },

    // Modern Modal Styles
    modernModalOverlay: {
        flex: 1,
        backgroundColor: 'rgba(0, 0, 0, 0.9)',
        justifyContent: 'flex-end',
    },
    modernModalContainer: {
        flex: 1,
        marginTop: 100,
        borderTopLeftRadius: 25,
        borderTopRightRadius: 25,
        overflow: 'hidden',
    },
    modalGradient: {
        flex: 1,
        paddingBottom: 30,
    },
    modernModalHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 20,
        borderBottomWidth: 1,
        borderBottomColor: 'rgba(255,255,255,0.1)',
    },
    modernCloseButton: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    modernModalTitle: {
        flex: 1,
        fontSize: 20,
        fontWeight: '700',
        color: '#fff',
        textAlign: 'center',
    },
    headerSpacer: {
        width: 40,
    },

    // Search Container
    searchContainer: {
        paddingHorizontal: 20,
        paddingVertical: 20,
    },
    searchBarContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: 25,
    },
    modernSearchBar: {
        flex: 1,
        fontSize: 16,
        color: '#fff',
        marginLeft: 12,
    },

    // Music List Container
    musicListContainer: {
        flex: 1,
        paddingHorizontal: 20,
    },
    modernLoader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loaderIconContainer: {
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
    loaderText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '600',
    },

    // Modern Music Row
    modernMusicRow: {
        marginBottom: 12,
        borderRadius: 16,
        overflow: 'hidden',
    },
    musicRowGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
    },
    albumImageContainer: {
        position: 'relative',
        marginRight: 16,
    },
    modernMusicImage: {
        width: 56,
        height: 56,
        borderRadius: 12,
    },
    imageOverlay: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        height: 20,
        borderBottomLeftRadius: 12,
        borderBottomRightRadius: 12,
    },
    modernMusicInfo: {
        flex: 1,
    },
    modernMusicName: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 4,
    },
    modernSingerName: {
        color: 'rgba(255, 255, 255, 0.7)',
        fontSize: 14,
    },
    modernPlayButton: {
        borderRadius: 20,
        overflow: 'hidden',
    },
    playButtonGradient: {
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        elevation: 6,
    },
});

export default VideoEdit;
