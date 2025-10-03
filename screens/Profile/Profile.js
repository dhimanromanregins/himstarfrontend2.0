import React, {useEffect, useState, useRef, useContext} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  RefreshControl,
  FlatList,
  ToastAndroid,
  Modal,
  ActivityIndicator,
  TouchableOpacity,
  Animated,
  Easing,
  Platform,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import {profile, myCompetitions, userVideos} from '../../actions/ApiActions';
import {BASE_URL} from '../../actions/APIs';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {MainContext} from '../../others/MyContext';
import Video from 'react-native-video';
import Clipboard from '@react-native-clipboard/clipboard';
import EllipseSvg from './../../assets/images/Ellipse 8.svg';
import Points from './../../assets/images/Points.svg';
import {Dimensions} from 'react-native';
import LoadingAnimation from './LoadingAnimation';

// Animated Award Item Component
const AnimatedAwardItem = React.memo(({award, index}) => {
  const awardAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(awardAnim, {
        toValue: 1,
        duration: 600,
        delay: index * 100,
        easing: Easing.out(Easing.back(1.1)),
        useNativeDriver: true,
      }).start();
    }, 100);
    
    return () => clearTimeout(timer);
  }, [index]);
  
  return (
    <Animated.View
      style={{
        opacity: awardAnim,
        transform: [
          {
            scale: awardAnim.interpolate({
              inputRange: [0, 1],
              outputRange: [0.5, 1],
            }),
          },
        ],
      }}>
      <Image
        source={{uri: BASE_URL + award.image}}
        style={styles.image}
      />
    </Animated.View>
  );
});

// Awards Row Component
const AwardsRow = React.memo(({awards}) => {
  return (
    <View style={styles.imageRow}>
      {awards.map((award, index) => (
        <AnimatedAwardItem key={index} award={award} index={index} />
      ))}
    </View>
  );
});

const Profile = ({route, navigation}) => {
  const {username} = route.params;
  const [profileData, setProfileData] = useState({});
  const [loading, setLoading] = useState(true);
  const [settingsVisible, setSettingsVisible] = useState(false);
  const slideAnim = useRef(new Animated.Value(300)).current;
  const [refreshing, setRefreshing] = useState(false);
  const [isScreenFocused, setIsScreenFocused] = useState(true);
  const [videosPlaying, setVideosPlaying] = useState({});
  const {profileReload, setProfileReload} = useContext(MainContext);
  const [currentTab, setCurrentTab] = useState(0);
  const [myContests, setMyContests] = useState([]);
  const [myVideos, setMyVideos] = useState([]);
  const [contestsLoading, setContestsLoading] = useState(false);
  const [videosLoading, setVideosLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.8)).current;
  const cardAnimations = useRef([...Array(2)].map(() => new Animated.Value(0))).current;

  // Helper function to check if a video URL is valid
  const isValidVideoUrl = (url) => {
    if (!url) return false;
    const videoExtensions = ['.mp4', '.mov', '.avi', '.mkv', '.wmv', '.m4v', '.webm'];
    const fullUrl = url.includes('http') ? url : BASE_URL + url;
    return videoExtensions.some(ext => fullUrl.toLowerCase().includes(ext.toLowerCase()));
  };

  // Helper function to construct proper competition banner image URL
  const getCompetitionImageUrl = (comp) => {
    let imageUrl = '';
    
    if (comp?.banner_image && !comp.banner_image.includes('.mp4')) {
      if (comp.banner_image.includes('media') || comp.banner_image.startsWith('/media')) {
        imageUrl = BASE_URL + (comp.banner_image.startsWith('/') ? comp.banner_image.slice(1) : comp.banner_image);
      } else if (comp.banner_image.startsWith('http')) {
        imageUrl = comp.banner_image;
      } else {
        imageUrl = BASE_URL + 'media/' + comp.banner_image;
      }
    } else if (comp?.file_uri && !comp.file_uri.includes('.mp4')) {
      imageUrl = comp.file_uri.startsWith('http') ? comp.file_uri : BASE_URL + comp.file_uri;
    } else if (comp?.image) {
      imageUrl = comp.image.startsWith('http') ? comp.image : BASE_URL + comp.image;
    }
    
    console.log('Competition image URL constructed:', imageUrl, 'for competition:', comp?.name);
    return imageUrl;
  };

  // Helper function to construct proper profile/cover image URLs
  const getProfileImageUrl = (imagePath, imageType = 'image') => {
    console.log(`=== ${imageType.toUpperCase()} URL CONSTRUCTION DEBUG ===`);
    console.log('Input imagePath:', imagePath);
    console.log('BASE_URL:', BASE_URL);
    
    if (!imagePath) {
      console.log(`No ${imageType} path provided, returning null`);
      return null;
    }
    
    let constructedUrl = '';
    
    // If it's already a complete URL, use as is
    if (imagePath.startsWith('http')) {
      constructedUrl = imagePath;
      console.log(`Complete URL detected for ${imageType}, using as is:`, constructedUrl);
      return constructedUrl;
    }
    
    // If it contains media path or starts with media, construct properly
    if (imagePath.includes('media') || imagePath.startsWith('/media')) {
      constructedUrl = BASE_URL + (imagePath.startsWith('/') ? imagePath.slice(1) : imagePath);
      console.log(`Media path detected for ${imageType}, constructed URL:`, constructedUrl);
      return constructedUrl;
    }
    
    // Default case: prepend BASE_URL and media path
    constructedUrl = BASE_URL + 'media/' + imagePath;
    console.log(`Default case for ${imageType}, constructed URL:`, constructedUrl);
    console.log(`=== END ${imageType.toUpperCase()} URL DEBUG ===`);
    
    return constructedUrl;
  };

  // Handle screen focus for video management
  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      console.log('Profile screen focused');
      setIsScreenFocused(true);
    });
    const unsubscribeBlur = navigation.addListener('blur', () => {
      console.log('Profile screen blurred - pausing all videos');
      setIsScreenFocused(false);
      setVideosPlaying({}); // Clear all playing states
    });
    return () => {
      unsubscribe();
      unsubscribeBlur();
    };
  }, [navigation]);

  const fetchMyContests = async () => {
    setContestsLoading(true);
    let result;
    if (username) {
      result = await myCompetitions(navigation, username);
    } else {
      result = await myCompetitions(navigation);
    }
    if (result[0] === 200) {
      setMyContests(result[1]);
    }
    setContestsLoading(false);
  };

  const fetchMyVideos = async () => {
    setVideosLoading(true);
    let result;
    if (username) {
      result = await userVideos(navigation, username);
    } else {
      result = await userVideos(navigation);
    }
    if (result[0] === 200) {
      setMyVideos(result[1]);
    }
    setVideosLoading(false);
  };

  const openSettings = () => {
    setSettingsVisible(true);
    Animated.timing(slideAnim, {
      toValue: 0, // Move to visible position
      duration: 300,
      easing: Easing.out(Easing.ease),
      useNativeDriver: false,
    }).start();
  };

  useEffect(() => {
    if (profileReload) {
      fetchprofile();
      setProfileReload(false);
    }
  }, [profileReload]);

  const closeSettings = () => {
    Animated.timing(slideAnim, {
      toValue: 300, // Move off-screen
      duration: 300,
      easing: Easing.in(Easing.ease),
      useNativeDriver: false,
    }).start(() => setSettingsVisible(false));
  };

  const fetchprofile = async () => {
    setLoading(true);
    setRefreshing(true);
    const result = username
      ? await profile(navigation, username)
      : await profile(navigation);
    if (result[0] === 200) {
      console.log('result[1]>>>', result[1])
      setProfileData(result[1]);
      // Trigger animations after data is loaded
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 800,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.spring(scaleAnim, {
          toValue: 1,
          tension: 50,
          friction: 8,
          useNativeDriver: true,
        }),
        ...cardAnimations.map((anim, index) =>
          Animated.timing(anim, {
            toValue: 1,
            duration: 600,
            delay: index * 200,
            easing: Easing.out(Easing.back(1.2)),
            useNativeDriver: true,
          })
        ),
      ]).start();
    } else {
      ToastAndroid.show(result[1], ToastAndroid.SHORT);
    }
    setLoading(false);
    setRefreshing(false);
  };

  const handleSettingsOption = option => {
    setSettingsVisible(false);
    if (option === 'EditProfile') {
      navigation.navigate(option, {profileData: profileData});
    } else {
      navigation.navigate(option);
    }
  };

  useEffect(() => {
    fetchprofile();
    fetchMyContests();
  }, []);

  const logout = async () => {
    setLoading(true);
    setSettingsVisible(false);
    await AsyncStorage.removeItem('AuthToken');
    await AsyncStorage.removeItem('AuthUser');
    await AsyncStorage.removeItem('AuthId');
    await AsyncStorage.removeItem('RegAuthId');
    await AsyncStorage.removeItem('AuthEmail');
    await AsyncStorage.removeItem('AuthName');
    await AsyncStorage.removeItem('AuthPhone');
    await AsyncStorage.removeItem('AuthImage');
    ToastAndroid.show('Logout successfully.', ToastAndroid.SHORT);
    setLoading(false);
    navigation.navigate('Login');
  };

  const tabSwitch = () => {
    // Add haptic feedback for better UX
    if (Platform.OS === 'android') {
      // Simple vibration feedback
    }
    
    if (currentTab === 0) {
      setCurrentTab(1);
      fetchMyVideos();
    } else {
      setCurrentTab(0);
      fetchMyContests();
    }
  };

  const viewCompetition = comp => {
    navigation.navigate('ViewComp', {
      compId: comp.id,
      compType: comp.competition_type,
    });
  };

  // Animated Competition Item Component
  const AnimatedCompetitionItem = React.memo(({comp, index, onPress}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    
    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 600,
          delay: index * 100,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }).start();
      }, 50);
      
      return () => clearTimeout(timer);
    }, [index]);

    return (
      <Animated.View
        style={{
          opacity: animatedValue,
          transform: [
            {
              translateY: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [50, 0],
              }),
            },
            {
              scale: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 1],
              }),
            },
          ],
        }}>
        <TouchableOpacity
          onPress={() => onPress(comp)}
          style={[
            styles.competitions,
            !comp.is_active && styles.inactiveCompetition,
          ]}
          activeOpacity={0.9}>
          <View>
            <Image
              source={{
                uri: getCompetitionImageUrl(comp),
              }}
              style={[
                styles.competitionImage,
                !comp.is_active && styles.inactiveCompetitionImage,
              ]}
              onError={(error) => {
                console.log('Competition banner image failed to load:', getCompetitionImageUrl(comp), error.nativeEvent.error);
              }}
              onLoad={() => {
                console.log('Competition banner image loaded successfully:', getCompetitionImageUrl(comp));
              }}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)', 'rgba(0,0,0,0.9)']}
              style={styles.gradientOverlay}>
              <Text style={styles.competitionsNameText}>{comp.name}</Text>
              <View style={styles.detailRow}>
                <Text style={styles.overlayDetailText}>
                  Registration Start: {comp.registration_start_date}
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
            </LinearGradient>
            {comp.is_close && (
              <View style={styles.inactiveOverlay}>
                <Text style={styles.inactiveText}>Closed</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  const renderCompetitions = ({item: comp, index}) => {
    return <AnimatedCompetitionItem comp={comp} index={index} onPress={viewCompetition} />;
  };

  const openVideos = (id)=>{
    if (username){
      navigation.navigate('Reels', {vId: id});
    }
    else {
      navigation.navigate('MyVideos', {vId: id});
    }
  };

  // Function to construct proper video URL
  const getVideoUrl = (item) => {
    if (!item) return '';
    
    let videoUrl = '';
    
    // Check different possible video property names
    if (item?.video_file) {
      videoUrl = item.video_file.includes('http') ? item.video_file : BASE_URL + (item.video_file.startsWith('/') ? item.video_file.slice(1) : item.video_file);
    } else if (item?.video_url) {
      videoUrl = item.video_url.includes('http') ? item.video_url : BASE_URL + (item.video_url.startsWith('/') ? item.video_url.slice(1) : item.video_url);
    } else if (item?.video) {
      videoUrl = item.video.includes('http') ? item.video : BASE_URL + (item.video.startsWith('/') ? item.video.slice(1) : item.video);
    } else if (item?.file_uri && item.file_uri.includes('.mp4')) {
      videoUrl = item.file_uri.includes('http') ? item.file_uri : BASE_URL + (item.file_uri.startsWith('/') ? item.file_uri.slice(1) : item.file_uri);
    }
    
    return videoUrl;
  };

  // Animated Video Item Component
  const AnimatedVideoItem = React.memo(({item, index, onPress}) => {
    const screenWidth = Dimensions.get('window').width;
    const videoWidth = (screenWidth - 40) / 3;
    const videoAnimValue = useRef(new Animated.Value(0)).current;
    const videoUrl = getVideoUrl(item);

    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.timing(videoAnimValue, {
          toValue: 1,
          duration: 500,
          delay: (index % 9) * 50,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }).start();
      }, 50);
      
      return () => clearTimeout(timer);
    }, [index]);

    // Don't render if no valid video URL
    if (!videoUrl) {
      return null;
    }

    return (
      <Animated.View
        style={{
          opacity: videoAnimValue,
          transform: [
            {
              scale: videoAnimValue.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 1],
              }),
            },
          ],
        }}>
        <TouchableOpacity
          style={[
            styles.videoItem,
            {width: videoWidth, height: videoWidth * 1.5},
          ]}
          onPress={() => onPress(item.id)}
          activeOpacity={0.8}>
          <Video
            muted
            source={{uri: videoUrl}}
            resizeMode="cover"
            style={styles.videoThumbnail}
          />
          <View style={styles.videoOverlay}>
            <Icon name="play" size={20} color="white" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  const renderVideos = ({item, index}) => {
    return <AnimatedVideoItem item={item} index={index} onPress={openVideos} />;
  };

  const copyUsername = id => {
    Clipboard.setString(id);
    ToastAndroid.show('Copied!', ToastAndroid.SHORT);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.scrollContainer}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={fetchprofile}
          colors={['#B94EA0', '#9Bd35A', '#689F38']}
          progressBackgroundColor="#ffffff"
          tintColor="#B94EA0"
        />
      }>
      {!username && (
        <Animated.View style={[styles.header, {opacity: fadeAnim}]}>
          <TouchableOpacity onPress={openSettings} style={styles.settingsButton}>
            <LinearGradient
              colors={['rgba(185, 78, 160, 0.8)', 'rgba(185, 78, 160, 0.6)']}
              style={styles.settingsGradient}>
              <Icon name="settings" size={24} color="white" />
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      )}

      <View style={styles.bannerContainer}>
        <Image
          source={(() => {
            const imageUrl = profileData.cover_image ? getProfileImageUrl(profileData.cover_image, 'cover') : null;
            console.log('Cover image final URL:', imageUrl);
            return imageUrl ? { uri: imageUrl } : require('./../../assets/images/new-logo.jpg');
          })()}
          style={styles.bannerImage}
          onError={(error) => {
            console.log('❌ Cover image FAILED to load:');
            console.log('- URL:', getProfileImageUrl(profileData.cover_image, 'cover'));
            console.log('- Error:', error.nativeEvent.error);
            console.log('- profileData.cover_image:', profileData.cover_image);
          }}
          onLoad={() => {
            console.log('✅ Cover image loaded successfully:', getProfileImageUrl(profileData.cover_image, 'cover'));
          }}
        />
        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.3)']}
          style={styles.bannerGradient}
        />
      </View>

      <Animated.View style={[styles.profileImageContainer, {
        opacity: fadeAnim,
        transform: [{scale: scaleAnim}]
      }]}>
        <Image
          source={(() => {
            const imageUrl = profileData.profile_image ? getProfileImageUrl(profileData.profile_image, 'profile') : null;
            console.log('Profile image final URL:', imageUrl);
            return imageUrl ? { uri: imageUrl } : require('./../../assets/images/dp.png');
          })()}
          style={styles.profileImage}
          onError={(error) => {
            console.log('❌ Profile image FAILED to load:');
            console.log('- URL:', getProfileImageUrl(profileData.profile_image, 'profile'));
            console.log('- Error:', error.nativeEvent.error);
            console.log('- profileData.profile_image:', profileData.profile_image);
          }}
          onLoad={() => {
            console.log('✅ Profile image loaded successfully:', getProfileImageUrl(profileData.profile_image, 'profile'));
          }}
        />
        <View style={styles.profileImageBorder} />
      </Animated.View>

      <Animated.View style={[styles.nameContainer, {opacity: fadeAnim}]}>
        <Text style={styles.name}>
          {profileData.first_name} {profileData.last_name}
        </Text>
        <View style={styles.usernameContainer}>
          <Text style={styles.name1}>{profileData.username}</Text>
          <TouchableOpacity 
            onPress={() => copyUsername(profileData.username)}
            style={styles.copyButton}>
            <Icon name="copy" size={18} color="#B94EA0" />
          </TouchableOpacity>
        </View>
      </Animated.View>
      <Animated.View style={[styles.cardsContainer, {opacity: fadeAnim}]}>
        <Animated.View style={[styles.card, {
          opacity: cardAnimations[0],
          transform: [{
            translateY: cardAnimations[0].interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          }],
        }]}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.cardGradient}>
            <EllipseSvg width={40} height={40} style={styles.cardImage} />
            <View style={styles.cardContent}>
              <Text style={styles.cardNumber1}>{profileData.total_likes || 0}</Text>
              <Text style={styles.cardTitle}>Votes</Text>
            </View>
          </LinearGradient>
        </Animated.View>

        <Animated.View style={[styles.card, {
          opacity: cardAnimations[1],
          transform: [{
            translateY: cardAnimations[1].interpolate({
              inputRange: [0, 1],
              outputRange: [30, 0],
            }),
          }],
        }]}>
          <TouchableOpacity 
            onPress={() => navigation.navigate('Wallet')}
            style={styles.cardTouchable}
            activeOpacity={0.8}>
            <LinearGradient
              colors={['#f093fb', '#f5576c']}
              style={styles.cardGradient}>
              <Points width={40} height={40} style={styles.cardImage} />
              <View style={styles.cardContent}>
                <Text style={styles.cardNumber1}>{profileData.points || 0}</Text>
                <Text style={styles.cardTitle}>Points</Text>
              </View>
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <LoadingAnimation size={80} colors={['#B94EA0', '#764ba2', '#667eea']} />
          <Text style={styles.loadingText}>Loading profile...</Text>
        </View>
      </Modal>

      <Animated.View style={[styles.cardRow2, {opacity: fadeAnim}]}>
        <View style={styles.cardColumn}>
          <Text style={styles.cardNumber}>
            {profileData.participations ? profileData.participations.length : 0}
          </Text>
          <Text style={styles.cardSubtitle}>Contest Entered</Text>
        </View>
        <View style={styles.cardColumn}>
          <Text style={styles.cardNumber}>0</Text>
          <Text style={styles.cardSubtitle}>Top 50</Text>
        </View>
      </Animated.View>
      
      {profileData.eligible_awards &&
        profileData.eligible_awards.length > 0 && (
          <Animated.View style={{opacity: fadeAnim}}>
            <Text style={styles.subHeading}>Awards</Text>
            <AwardsRow awards={profileData.eligible_awards} />
          </Animated.View>
        )}

      <Animated.View style={[styles.myAwards, {opacity: fadeAnim}]}>
        <TouchableOpacity
          onPress={() => (currentTab === 0 ? null : tabSwitch())}
          style={[styles.myAwardsTab, currentTab === 0 && styles.activeTab]}
          activeOpacity={0.8}>
          <LinearGradient
            colors={currentTab === 0 ? ['#B94EA0', '#764ba2'] : ['transparent', 'transparent']}
            style={styles.tabGradient}>
            <Icon
              name="trophy-outline"
              size={28}
              color={currentTab === 0 ? '#fff' : '#666'}
            />
          </LinearGradient>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => (currentTab === 1 ? null : tabSwitch())}
          style={[styles.myVideosTab, currentTab === 1 && styles.activeTab]}
          activeOpacity={0.8}>
          <LinearGradient
            colors={currentTab === 1 ? ['#B94EA0', '#764ba2'] : ['transparent', 'transparent']}
            style={styles.tabGradient}>
            <Icon
              name={'film'}
              size={28}
              color={currentTab === 1 ? '#fff' : '#666'}
            />
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>

      {currentTab === 0 && (
        <Animated.View style={{opacity: fadeAnim}}>
          <View style={styles.myContestsContainer}>
            {!contestsLoading ? (
              <FlatList
                data={myContests}
                renderItem={renderCompetitions}
                keyExtractor={(item, index) => item.id ? item.id.toString() : `comp_${index}`}
                contentContainerStyle={
                  myContests.length
                    ? styles.listContainer
                    : styles.emptyListContainer
                }
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.noVideosContainer}>
                    <View style={styles.iconWrapper}>
                      <LinearGradient
                        colors={['#f093fb', '#f5576c']}
                        style={styles.emptyIconGradient}>
                        <Icon name="trophy-outline" size={50} color="white" />
                      </LinearGradient>
                    </View>
                    <Text style={styles.noCompetitionsText}>
                      You haven't joined any contests yet. Start participating
                      and showcase your skills!
                    </Text>
                  </View>
                }
              />
            ) : (
              <View style={styles.loaderContainer}>
                <LoadingAnimation size={60} colors={['#B94EA0', '#f5576c']} />
                <Text style={styles.loadingText}>Loading contests...</Text>
              </View>
            )}
          </View>
        </Animated.View>
      )}

      {currentTab === 1 && (
        <Animated.View style={{opacity: fadeAnim}}>
          <View style={styles.myVideosContainer}>
            {!videosLoading ? (
              <FlatList
                data={myVideos}
                renderItem={renderVideos}
                keyExtractor={(item, index) => item.id ? item.id.toString() : `video_${index}`}
                numColumns={3}
                contentContainerStyle={
                  myVideos.length
                    ? styles.gridContainer
                    : styles.emptyListContainer
                }
                showsVerticalScrollIndicator={false}
                ListEmptyComponent={
                  <View style={styles.noVideosContainer}>
                    <View style={styles.iconWrapper}>
                      <LinearGradient
                        colors={['#667eea', '#764ba2']}
                        style={styles.emptyIconGradient}>
                        <Icon name="videocam-outline" size={50} color="white" />
                      </LinearGradient>
                    </View>
                    <Text style={styles.noCompetitionsText}>
                      No videos uploaded yet. Share your experiences by
                      uploading videos!
                    </Text>
                  </View>
                }
              />
            ) : (
              <View style={styles.loaderContainer}>
                <LoadingAnimation size={60} colors={['#667eea', '#764ba2']} />
                <Text style={styles.loadingText}>Loading videos...</Text>
              </View>
            )}
          </View>
        </Animated.View>
      )}

      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#B94EA0" />
        </View>
      </Modal>

      {settingsVisible && (
        <Modal
          transparent={true}
          animationType="fade"
          visible={settingsVisible}
          onRequestClose={closeSettings}>
          <TouchableOpacity 
            style={styles.modalBackground}
            activeOpacity={1}
            onPress={closeSettings}>
            <Animated.View
              style={[
                styles.settingsModal,
                {transform: [{translateX: slideAnim}]},
              ]}>
              <LinearGradient
                colors={['#ffffff', '#f8f9fa']}
                style={styles.modalContent}>
                <Text style={styles.modalTitle}>Settings</Text>
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => handleSettingsOption('EditProfile')}
                  activeOpacity={0.8}>
                  <Icon name="person-outline" size={20} color="#333" />
                  <Text style={styles.modalOptionText}>Edit Profile</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalOption}
                  onPress={() => handleSettingsOption('ChangePassword')}
                  activeOpacity={0.8}>
                  <Icon name="lock-closed-outline" size={20} color="#333" />
                  <Text style={styles.modalOptionText}>
                    {profileData.is_password ? 'Change' : 'Create'} Password
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.modalOption, styles.logoutOption]} 
                  onPress={logout}
                  activeOpacity={0.8}>
                  <Icon name="log-out-outline" size={20} color="#ff4757" />
                  <Text style={[styles.modalOptionText, styles.logoutText]}>Logout</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.modalClose}
                  onPress={closeSettings}
                  activeOpacity={0.8}>
                  <Text style={styles.modalCloseText}>Close</Text>
                </TouchableOpacity>
              </LinearGradient>
            </Animated.View>
          </TouchableOpacity>
        </Modal>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 30,
    backgroundColor: '#f8f9fa',
  },
  header: {
    position: 'absolute',
    top: 40,
    right: 20,
    zIndex: 10,
  },
  settingsButton: {
    borderRadius: 25,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  settingsGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bannerContainer: {
    position: 'relative',
    marginBottom: 60,
  },
  bannerImage: {
    width: '100%',
    height: 250,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  bannerGradient: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    height: '50%',
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
  },
  profileImageContainer: {
    position: 'absolute',
    top: 170,
    alignSelf: 'center',
    zIndex: 2,
  },
  profileImage: {
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 5,
    borderColor: '#fff',
  },
  profileImageBorder: {
    position: 'absolute',
    width: 140,
    height: 140,
    borderRadius: 70,
    borderWidth: 2,
    borderColor: '#B94EA0',
    top: -5,
    left: -5,
    opacity: 0.3,
  },
  nameContainer: {
    alignItems: 'center',
    marginTop: 20,
    marginBottom: 20,
  },
  name: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2c3e50',
    textAlign: 'center',
    marginBottom: 8,
  },
  usernameContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f1f2f6',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 8,
  },
  name1: {
    fontSize: 16,
    color: '#57606f',
    fontWeight: '500',
  },
  copyButton: {
    padding: 4,
    borderRadius: 12,
    backgroundColor: '#fff',
  },
  subHeading: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginTop: 25,
    marginBottom: 15,
    textAlign: 'center',
  },
  imageRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 15,
    paddingHorizontal: 20,
    marginBottom: 20,
  },
  image: {
    width: 60,
    height: 60,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  cardsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 20,
    paddingHorizontal: 20,
    gap: 15,
  },
  card: {
    flex: 1,
    borderRadius: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.3,
    shadowRadius: 10,
    overflow: 'hidden',
  },
  cardTouchable: {
    flex: 1,
  },
  cardGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 15,
  },
  cardImage: {
    marginBottom: 10,
  },
  cardContent: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardRow2: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingHorizontal: 40,
    marginTop: 25,
    gap: 40,
  },
  cardColumn: {
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 5,
    minWidth: 100,
  },
  cardNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#B94EA0',
    marginBottom: 5,
  },
  cardTitle: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  cardNumber1: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
  },
  cardSubtitle: {
    fontSize: 13,
    color: '#7f8c8d',
    textAlign: 'center',
    fontWeight: '500',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 249, 250, 0.9)',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
  },
  modalBackground: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  settingsModal: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: 250,
    height: '100%',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: -2, height: 0},
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  modalContent: {
    flex: 1,
    borderTopLeftRadius: 25,
    borderBottomLeftRadius: 25,
    paddingVertical: 40,
    paddingHorizontal: 25,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 30,
    textAlign: 'center',
  },
  modalOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginVertical: 5,
    borderRadius: 12,
    backgroundColor: 'rgba(185, 78, 160, 0.05)',
    gap: 12,
  },
  logoutOption: {
    backgroundColor: 'rgba(255, 71, 87, 0.05)',
    marginTop: 15,
  },
  modalOptionText: {
    fontSize: 16,
    color: '#2c3e50',
    fontWeight: '500',
  },
  logoutText: {
    color: '#ff4757',
  },
  modalClose: {
    marginTop: 25,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: '#ddd',
  },
  modalCloseText: {
    color: '#666',
    fontSize: 16,
    textAlign: 'center',
    fontWeight: '600',
  },
  myAwards: {
    flexDirection: 'row',
    marginTop: 30,
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 25,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.15,
    shadowRadius: 5,
    overflow: 'hidden',
  },
  myAwardsTab: {
    flex: 1,
  },
  myVideosTab: {
    flex: 1,
  },
  activeTab: {
    elevation: 8,
  },
  tabGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 15,
  },
  myContestsContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    marginTop: 15,
  },
  myVideosContainer: {
    flex: 1,
    backgroundColor: 'transparent',
    marginTop: 15,
  },
  competitions: {
    marginBottom: 20,
    marginHorizontal: 20,
    backgroundColor: '#fff',
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.25,
    shadowRadius: 8,
  },
  competitionImage: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
  },
  gradientOverlay: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    padding: 15,
    paddingTop: 40,
  },
  overlayDetails: {
    position: 'absolute',
    bottom: 0,
    width: '100%',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    padding: 10,
  },
  competitionsNameText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: {width: 1, height: 1},
    textShadowRadius: 3,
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
    opacity: 0.9,
  },
  listContainer: {
    paddingBottom: 20,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
  },
  iconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyIconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noCompetitionsText: {
    fontSize: 16,
    padding: 20,
    color: '#7f8c8d',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 24,
  },
  gridContainer: {
    flexGrow: 1,
    paddingHorizontal: 10,
  },
  videoItem: {
    flex: 1,
    margin: 2,
    borderRadius: 10,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
    backgroundColor: '#fff',
  },
  videoThumbnail: {
    width: '100%',
    height: '100%',
  },
  videoOverlay: {
    position: 'absolute',
    bottom: 8,
    right: 8,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    borderRadius: 15,
    padding: 6,
  },
  noVideosContainer: {
    justifyContent: 'center',
    alignItems: 'center',
    flex: 1,
    paddingVertical: 60,
  },
  inactiveCompetition: {
    opacity: 0.6,
  },
  inactiveCompetitionImage: {
    opacity: 0.5,
  },
  inactiveOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  inactiveText: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    backgroundColor: '#ff4757',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
});

export default Profile;
