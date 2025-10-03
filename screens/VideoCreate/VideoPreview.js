import React, { useEffect, useState, useContext, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ActivityIndicator, ToastAndroid, Dimensions, StatusBar } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import Video from 'react-native-video';
import { mergeVideo, removeTempVideo, postCreate, saveTempParticipant } from '../../actions/ApiActions';
import { BASE_URL } from '../../actions/APIs';
import { MainContext } from '../../others/MyContext';
import AsyncStorage from '@react-native-async-storage/async-storage';


const VideoPreview = ({ route, navigation }) => {
    const { uri, videoDimensions, musicUri, competition } = route.params;
    const [tempVideoDimensions, setTempVideoDimensions] = useState({ width: '100%', height: 300 });
    const [loading, setLoading] = useState(true);
    const [videoUri, setVideoUri] = useState(uri);
    const [isPlaying, setIsPlaying] = useState(true);
    const [videoError, setVideoError] = useState(false);
    const { setHomeReload } = useContext(MainContext);
    const screenWidth = Dimensions.get('window').width;
    const videoRef = useRef(null);

    // Debug logging
    useEffect(() => {
        console.log('🎬 VideoPreview initialized with:');
        console.log('📹 Video URI:', uri);
        console.log('📐 Video Dimensions:', videoDimensions);
        console.log('🎵 Music URI:', musicUri);
        console.log('🏆 Competition:', competition?.name || competition?.id);
    }, []);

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

    const mergeProcess = async()=>{
        try{
            console.log(videoDimensions, '**********Merging Video**********', videoUri, '|||', musicUri, '|||', competition.id);
            const formData = new FormData();
            formData.append('video', {
                uri: videoUri,
                type: 'video/mp4',
                name: 'video.mp4',
            });
            formData.append('music', musicUri);
            formData.append('competition_id', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
            const result = await mergeVideo(navigation, formData);
            console.log('Results: ', result);
            if (result[0] === 200){
                // Fix URL construction to avoid double slashes
                const mergedVideoPath = result[1].merged_video;
                const videoURL = mergedVideoPath.includes('http') 
                    ? mergedVideoPath 
                    : BASE_URL + (mergedVideoPath.startsWith('/') ? mergedVideoPath : '/' + mergedVideoPath);
                console.log('🔗 Constructed video URL:', videoURL);
                setVideoUri(videoURL);
            }
            else{
                ToastAndroid.show('Video processing failed, please try again!', ToastAndroid.SHORT);
                navigation.goBack();
            }
        }
        catch(error){
            ToastAndroid.show('Video processing failed, please try again!', ToastAndroid.SHORT);
            navigation.goBack();
        }
        finally{
            setLoading(false);
        }
    };

    useEffect(() => {
        console.log('VideoPrev Screen', videoUri);
        console.log('🔄 Competition temp_video:', competition?.temp_video);
        console.log('🎵 Music URI exists:', !!musicUri);
        
        if (competition?.temp_video){
            console.log('⚡ Using temp video - setting loading to false immediately');
            setLoading(false);
            return;
        }
        if (musicUri) {
            console.log('🎵 Music found - starting merge process');
            mergeProcess();
        }
        else {
            console.log('🚀 No music - setting loading to false immediately');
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
                navigation.navigate('Profile');
                return;
            };
            navigation.navigate('Payment', { competition: competition, amount: String(competition.price), firstName: name, email: email, phone: phone, reg_id: String(reg_id) });
        }
        catch(err){
            console.log('Error: ', err);
            ToastAndroid.show('Something went wrong, please try again.', ToastAndroid.SHORT);
        }
    };

    const participantUpdate = async () => {
        setLoading(true)
        const formData = new FormData();
        formData.append('competition', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
        const result = await postCreate(navigation, formData);
        if (result[0] === 200){
            ToastAndroid.show('Competition registration completed successfully.', ToastAndroid.SHORT);
            setHomeReload(true);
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

        if (!musicUri){
            setLoading(true);
            const formData = new FormData();
            formData.append('video', {
                uri: videoUri,
                type: 'video/mp4',
                name: 'video.mp4',
            });
            formData.append('competition', competition?.competition_type === 'competition' ? competition.id : competition?.competition?.id);
            const result = await saveTempParticipant(navigation, formData);
            console.log('Results: ', result);
            if (result[0] === 200){
                if (competition?.is_paid){
                    await participantUpdate();
                    return;
                }
                await compRegister();
            }
            else{
                ToastAndroid.show('Something went wrong!, please try again!', ToastAndroid.SHORT);
                navigation.goBack();
            }
            setLoading(false);
            return;
        };

        if (competition?.competition_type === 'competition' && !competition.is_done){
            await compRegister();
            return;
        };

        if (competition?.competition?.competition_type === 'tournament' && !competition.is_paid){
            await compRegister();
            return;
        };
    };

    const backToVideoEdit = async()=>{
        setIsPlaying(false);
        if (competition?.temp_video){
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
        if (competition?.temp_video) {
            console.log('📱 Temp video - adjusting dimensions');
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
        <>
            <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
            
            {/* Modern Back Button */}
            <View style={styles.backButtonContainer}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                    <LinearGradient
                        colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.4)']}
                        style={styles.backButtonGradient}>
                        <Icon name="arrow-back" size={24} color="white" />
                    </LinearGradient>
                </TouchableOpacity>
            </View>

            <View style={styles.container}>
                <View style={[styles.videoContainer, videoDimensions]}>
                    {videoUri && !videoError ? (
                        <Video
                            ref={videoRef}
                            source={{ uri: videoUri }}
                            style={videoDimensions || tempVideoDimensions}
                            resizeMode="cover"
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
                    ) : videoError ? (
                        <View style={styles.errorContainer}>
                            <Icon name="error" size={50} color="#ff6b6b" />
                            <Text style={styles.errorText}>Video failed to load</Text>
                            <Text style={styles.errorSubText}>URI: {videoUri?.substring(0, 50)}...</Text>
                            <TouchableOpacity 
                                style={styles.retryButton}
                                onPress={() => {
                                    setVideoError(false);
                                    setLoading(true);
                                }}
                            >
                                <Text style={styles.retryText}>Retry</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <View style={styles.placeholderContainer}>
                            <ActivityIndicator size="large" color="#B94EA0" />
                            <Text style={styles.placeholderText}>Loading Video...</Text>
                            <Text style={styles.placeholderSubText}>{videoUri?.substring(0, 50)}...</Text>
                            <TouchableOpacity 
                                style={styles.retryButton}
                                onPress={() => {
                                    console.log('🔄 Manual retry - resetting states');
                                    setLoading(false);
                                    setVideoError(false);
                                }}
                            >
                                <Text style={styles.retryText}>Skip Loading</Text>
                            </TouchableOpacity>
                        </View>
                    )}
                </View>

                {!loading && <View style={styles.controls}>
                    <TouchableOpacity 
                        onPress={togglePlayPause}
                        style={styles.playPauseButton}
                        activeOpacity={0.7}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
                            style={styles.playButtonGradient}>
                            <Icon name={isPlaying ? 'pause' : 'play-arrow'} size={50} color="white" />
                        </LinearGradient>
                    </TouchableOpacity>
                </View>}

                <View style={styles.navigationButtons}>
                    <TouchableOpacity 
                        style={[styles.backToVideoEdit, {width: !competition?.temp_video ? 80 : 150}]} 
                        onPress={backToVideoEdit}
                        activeOpacity={0.7}>
                        <LinearGradient
                            colors={['rgba(128,128,128,0.9)', 'rgba(96,96,96,0.9)']}
                            style={styles.buttonGradient}>
                            <Text style={styles.backToVideoEditText}>{!competition?.temp_video ? 'Back' : 'Change Video'}</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                    <TouchableOpacity 
                        style={styles.uploadVideo} 
                        onPress={uploadVideo}
                        activeOpacity={0.7}>
                        <LinearGradient
                            colors={['#B94EA0', '#9A3F8A']}
                            style={styles.buttonGradient}>
                            <Text style={styles.uploadVideoText}>Done</Text>
                        </LinearGradient>
                    </TouchableOpacity>
                </View>

                <Modal transparent={true} animationType="fade" visible={loading}>
                    <View style={styles.loaderContainer}>
                        <ActivityIndicator size="large" color='#B94EA0' />
                    </View>
                </Modal>
            </View>
        </>
    )
};

const styles = StyleSheet.create({
    backButtonContainer: {
        position: 'absolute',
        top: 50,
        left: 20,
        zIndex: 20,
    },
    backButton: {
        borderRadius: 25,
    },
    backButtonGradient: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.2)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 5,
    },
    container: { 
        flex: 1, 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#000' 
    },
    videoContainer: { 
        width: '100%', 
        justifyContent: 'center', 
        alignItems: 'center', 
        backgroundColor: '#333' 
    },
    errorContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        minHeight: 300,
    },
    errorText: {
        color: '#ff6b6b',
        fontSize: 18,
        marginTop: 10,
        textAlign: 'center',
    },
    errorSubText: {
        color: '#999',
        fontSize: 12,
        marginTop: 5,
        textAlign: 'center',
    },
    retryButton: {
        backgroundColor: '#B94EA0',
        padding: 10,
        borderRadius: 5,
        marginTop: 15,
    },
    retryText: {
        color: 'white',
        fontWeight: 'bold',
    },
    placeholderContainer: {
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
        minHeight: 300,
    },
    placeholderText: {
        color: 'white',
        fontSize: 16,
        marginTop: 10,
    },
    placeholderSubText: {
        color: '#999',
        fontSize: 12,
        marginTop: 5,
        textAlign: 'center',
    },
    controls: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        position: 'absolute',
        bottom: 100,
    },
    playPauseButton: {
        alignItems: 'center',
    },
    playButtonGradient: {
        width: 80,
        height: 80,
        borderRadius: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.3)',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        elevation: 8,
    },
    navigationButtons: {
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 50,
        width: '80%',
        position: 'absolute',
        bottom: 30,
    },
    backToVideoEdit: {
        borderRadius: 10,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 3,
    },
    buttonGradient: {
        paddingVertical: 12,
        paddingHorizontal: 20,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
        minWidth: 80,
    },
    backToVideoEditText: {
        fontSize: 18,
        color: 'white',
        fontWeight: '600',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    uploadVideo: {
        borderRadius: 10,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 5,
        elevation: 3,
    },
    uploadVideoText: {
        fontSize: 18,
        color: 'white',
        fontWeight: '600',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.8)',
    },
});

export default VideoPreview;
