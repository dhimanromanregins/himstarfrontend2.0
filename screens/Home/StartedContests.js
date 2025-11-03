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
  StatusBar,
  Platform,
  SafeAreaView,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import {
  getCategories,
  getBanners,
  getStartedCompetitions,
  getStartedTournaments,
} from '../../actions/ApiActions';
import {MainContext} from '../../others/MyContext';
import {BASE_URL} from '../../actions/APIs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {Easing} from 'react-native-reanimated';

const {width} = Dimensions.get('window'); // Get screen width
const padding = 10;
const sliderWidth = width - padding * 2; // Adjusting for padding
const itemWidth = sliderWidth - padding;

const StartedContests = ({navigation}) => {
  const [backPressedOnce, setBackPressedOnce] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const slideAnimation = useState(new Animated.Value(-300))[0];
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const carouselRef = useRef(null);
  const [activeCompetitions, setActiveCompetitions] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const {homeReload, setHomeReload} = useContext(MainContext);
  const [isModalVisible, setModalVisible] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [profileImage, setProfileImage] = useState(null);
  const [currentCate, setCurrentCate] = useState(null);
  const [numColumns, setNumColumns] = useState(2);

  // Animation references for modern transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  // Helper function to construct proper image URLs
  const getImageUrl = (comp) => {
    if (!comp) {
      return '';
    }

    let imageUrl = '';
    
    // First priority: banner_image (if it exists and is not a video)
    if (comp?.banner_image && typeof comp.banner_image === 'string' && !comp.banner_image.includes('.mp4')) {
      if (comp.banner_image.includes('media') || comp.banner_image.startsWith('/media')) {
        // Remove leading slash if present, then add to base URL
        imageUrl = BASE_URL + (comp.banner_image.startsWith('/') ? comp.banner_image.slice(1) : comp.banner_image);
      } else if (comp.banner_image.startsWith('http')) {
        // Already a complete URL
        imageUrl = comp.banner_image;
      } else {
        // Relative path, add media prefix
        imageUrl = BASE_URL + 'media/' + comp.banner_image;
      }
    } 
    // Second priority: file_uri (if it exists and is not a video)
    else if (comp?.file_uri && typeof comp.file_uri === 'string' && !comp.file_uri.includes('.mp4')) {
      if (comp.file_uri.startsWith('http')) {
        imageUrl = comp.file_uri;
      } else {
        // Handle relative paths
        imageUrl = BASE_URL + (comp.file_uri.startsWith('/') ? comp.file_uri.slice(1) : comp.file_uri);
      }
    } 
    // Third priority: image field
    else if (comp?.image && typeof comp.image === 'string') {
      if (comp.image.startsWith('http')) {
        imageUrl = comp.image;
      } else {
        imageUrl = BASE_URL + (comp.image.startsWith('/') ? comp.image.slice(1) : comp.image);
      }
    }
    
    return imageUrl;
  };

  // Placeholder component for failed images
  const ImagePlaceholder = ({ style, type = 'competition' }) => (
    <View style={[style, styles.imagePlaceholder]}>
      <Icon 
        name={type === 'tournament' ? 'trophy' : 'image'} 
        size={type === 'tournament' ? 40 : 30} 
        color="#B94EA0" 
      />
      <Text style={styles.placeholderText}>
        {type === 'tournament' ? 'Tournament' : 'Competition'}
      </Text>
    </View>
  );

  const fetchProfileImage = async () => {
    const image = await AsyncStorage.getItem('AuthImage');
    setProfileImage(image);
  };

  useEffect(() => {
    if (homeReload) {
      fetchAllData();
      setHomeReload(false);
    }
  }, [homeReload]);

  const waveAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Create a continuous loop of the wavy animation
    Animated.loop(
      Animated.sequence([
        Animated.timing(waveAnim, {
          toValue: 1,
          duration: 500,
          easing: Easing.sin, // You can adjust easing for a smoother effect
          useNativeDriver: true,
        }),
        Animated.timing(waveAnim, {
          toValue: 0,
          duration: 500,
          easing: Easing.sin,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, []);

  const rotateInterpolate = waveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '15deg'], // Rotate from 0 to 15 degrees for the wave effect
  });

  useFocusEffect(
    useCallback(() => {
      fetchProfileImage();
      return () => {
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

  const toggleColumns = () => {
    setNumColumns(numColumns === 2 ? 3 : 2); // Toggle between 2 and 3 columns
  };

  const fetchCategories = async () => {
    setCategories([]);
    const result = await getCategories(navigation);
    if (result[0] === 200) {
      setCategories(result[1]);
    }
  };

  const fetchBanners = async (bannerId = null) => {
    setBanners([]);
    const result = await getBanners(navigation);
    if (result[0] === 200) {
      setBanners(result[1].banners);
    }
  };

  const fetchCompetitions = async (bannerId = '') => {
    console.log('🎯 STARTING fetchCompetitions with bannerId:', bannerId);
    try {
      const result = await getStartedCompetitions(navigation, bannerId);
      console.log('🎯 COMPETITIONS API RESPONSE:', result);
      if (result[0] === 200) {
        const competitions = result[1]?.competitions || [];
        console.log('🎯 COMPETITIONS DATA:', competitions);
        console.log('🎯 COMPETITIONS COUNT:', competitions?.length || 0);
        setActiveCompetitions(competitions);
      } else {
        console.log('🎯 COMPETITIONS API ERROR:', result);
        setActiveCompetitions([]);
      }
    } catch (error) {
      console.log('🎯 COMPETITIONS FETCH ERROR:', error);
      setActiveCompetitions([]);
    }
  };

  const fetchTournaments = async (bannerId = '') => {
    console.log('🏆 STARTING fetchTournaments with bannerId:', bannerId);
    setTournaments([]);
    try {
      const result = await getStartedTournaments(navigation, bannerId);
      console.log('🏆 TOURNAMENTS API RESPONSE:', result);
      if (result[0] === 200) {
        console.log('🏆 TOURNAMENTS DATA:', result[1]);
        console.log('🏆 TOURNAMENTS COUNT:', result[1]?.length || 0);
        setTournaments(result[1]);
      } else {
        console.log('🏆 TOURNAMENTS API ERROR:', result);
        setTournaments([]);
      }
    } catch (error) {
      console.log('🏆 TOURNAMENTS FETCH ERROR:', error);
      setTournaments([]);
    }
  };





  useEffect(() => {
    fetchAllData();
  }, []);

  const fetchAllData = async () => {
    setLoading(true);
    
    try {
      await fetchCategories();
      await fetchBanners();
      await fetchCompetitions();
      await fetchTournaments();
    } catch (error) {
      // Handle error silently or with user-friendly message
    } finally {
      setLoading(false);
    }
    
    // Trigger entry animations after data loads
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
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.back(1.1)),
        useNativeDriver: true,
      }),
    ]).start();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAllData();
    setRefreshing(false);
  };

  const renderCategory = ({item}) => (
    <TouchableOpacity
      style={[
        styles.filterTag,
        {backgroundColor: item.isActive ? '#B94EA0' : 'white'},
      ]}
      onPress={() => filterApply(item.id)}>
      <Text>{item.name}</Text>
    </TouchableOpacity>
  );

  const filterApply = async id => {
    setLoading(true);
    const selectedCategory = categories.find(category => category.id === id);
    await fetchCompetitions(selectedCategory.isActive ? '' : id);
    await fetchTournaments(selectedCategory.isActive ? '' : id);
    const categoryUpdate = categories.map(category =>
      category.id === id
        ? {...category, isActive: !category.isActive}
        : {...category, isActive: false},
    );
    setCategories(categoryUpdate);
    const activeCategory = categoryUpdate.find(category => category.isActive);
    setCurrentCate(activeCategory ? activeCategory.id : null);
    setLoading(false);
    setModalVisible(false);
  };
  const toggleModal = () => setModalVisible(!isModalVisible);

  const onClose = () => {
    setModalVisible(false); // Close the modal by setting its visibility to false
  };

  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
    Animated.timing(slideAnimation, {
      toValue: menuVisible ? -300 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  // const renderBanner = ({ item }) => (
  //   <View style={styles.banner}>
  //     <Image source={{ uri: item?.banner_image && item?.banner_image?.includes('media') ? BASE_URL + item?.banner_image : item?.file_uri }} style={{ width: '100%', height: 170, borderRadius: 10 }} />
  //   </View>
  // );

  const viewCompetition = comp => {
    navigation.navigate('ViewComp', {
      compId: comp.id,
      compType: comp.competition_type,
    });
  };

  // Animated Competition Item Component
  const AnimatedCompetitionItem = React.memo(({competition, index}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    const [imageError, setImageError] = useState(false);
    
    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 600,
          delay: index * 100,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }).start();
      }, 200);
      
      return () => clearTimeout(timer);
    }, [index]);

    const imageUrl = getImageUrl(competition);

    return (
      <Animated.View
        style={{
          opacity: animatedValue,
          transform: [
            {
              translateY: animatedValue.interpolate({
                inputRange: [0, 1],
                outputRange: [30, 0],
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
          onPress={() => viewCompetition(competition)}
          style={styles.competitionCard}
          activeOpacity={0.9}>
          <LinearGradient
            colors={['#ffffff', '#f8f9fa']}
            style={styles.competitionCardGradient}>
            {imageError || !imageUrl ? (
              <ImagePlaceholder style={styles.competitionImage} type="competition" />
            ) : (
              <Image
                source={{ uri: imageUrl }}
                style={styles.competitionImage}
                onError={(error) => {
                  setImageError(true);
                }}
                onLoad={() => setImageError(false)}
              />
            )}
            
            {/* Status Badge */}
            <LinearGradient
              colors={['#10b981', '#059669']}
              style={styles.statusBadge}>
              <Icon name="play-circle" size={12} color="#fff" />
              <Text style={styles.statusText}>LIVE</Text>
            </LinearGradient>
            
            {/* Video Icon */}
            <View style={styles.videoIconContainer}>
              <LinearGradient
                colors={['rgba(0,0,0,0.7)', 'rgba(0,0,0,0.5)']}
                style={styles.videoIconBackground}>
                <Icon name="videocam" size={14} color="#fff" />
              </LinearGradient>
            </View>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  // Animated Tournament Item Component
  const AnimatedTournamentItem = React.memo(({comp, index}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    const [imageError, setImageError] = useState(false);
    
    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 700,
          delay: index * 150,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }).start();
      }, 300);
      
      return () => clearTimeout(timer);
    }, [index]);

    const imageUrl = getImageUrl(comp);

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
                outputRange: [0.9, 1],
              }),
            },
          ],
        }}>
        <TouchableOpacity
          onPress={() => viewCompetition(comp)}
          style={styles.tournamentCard}
          activeOpacity={0.9}>
          <LinearGradient
            colors={['#ffffff', '#f8f9fa']}
            style={styles.tournamentCardGradient}>
            {imageError || !imageUrl ? (
              <ImagePlaceholder style={styles.tournamentImage} type="tournament" />
            ) : (
              <Image
                source={{ uri: imageUrl }}
                style={styles.tournamentImage}
                onError={(error) => {
                  setImageError(true);
                }}
                onLoad={() => setImageError(false)}
              />
            )}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.8)']}
              style={styles.tournamentOverlay}>
              <View style={styles.tournamentDetails}>
                <Text style={styles.tournamentName}>{comp.name}</Text>
                <View style={styles.tournamentInfo}>
                  <View style={styles.infoItem}>
                    <Icon name="calendar" size={12} color="#fff" />
                    <Text style={styles.infoText}>Start: {comp.registration_open_date}</Text>
                  </View>
                  <View style={styles.infoItem}>
                    <Icon name="calendar" size={12} color="#fff" />
                    <Text style={styles.infoText}>End: {comp.registration_close_date}</Text>
                  </View>
                </View>
              </View>
            </LinearGradient>
            
            {/* Mega Contest Badge */}
            <LinearGradient
              colors={['#f59e0b', '#d97706']}
              style={styles.megaBadge}>
              <Icon name="trophy" size={12} color="#fff" />
              <Text style={styles.megaBadgeText}>MEGA</Text>
            </LinearGradient>
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  });



  const renderCompetition = competition => (
    <TouchableOpacity
      onPress={() => viewCompetition(competition)}
      key={competition.id}
      style={styles.upcomingCompetitionItem}>
      <Image
        source={{
          uri: getImageUrl(competition) || 'https://via.placeholder.com/300x200/f0f0f0/666666?text=Competition+Image',
        }}
        style={styles.upcomingCompetitionImage}
        onError={(error) => console.log('Competition image failed to load:', getImageUrl(competition), error.nativeEvent.error)}
      />

      {/* Video Icon */}
      <View style={styles.videoIconContainer}>
        <Icon name="videocam" size={15} color="#000" style={styles.videoIcon} />
      </View>

      {/* <View style={styles.upcomingCompetitionDetails}>
          <Text style={styles.upcomingCompetitionSlots}>
            {competition.remaining_slots}/{competition.max_participants}
          </Text>
          <Text style={styles.upcomingCompetitionDate}>
            {competition.registration_open_date}
          </Text>
        </View> */}
    </TouchableOpacity>
  );

  const navigateMenuOption = option => {
    toggleMenu();
    navigation.navigate(option);
  };
  const sliderWidth = Dimensions.get('window').width;
  const itemWidth = sliderWidth * 0.95;

  console.log('🎨 ===== RENDER STATE =====');
  console.log('🎨 Loading:', loading);
  console.log('🎨 Categories:', categories?.length || 0);
  console.log('🎨 Banners:', banners?.length || 0);
  console.log('🎨 Competitions:', activeCompetitions?.length || 0);
  console.log('🎨 Tournaments:', tournaments?.length || 0);
  console.log('🎨 ===== END RENDER STATE =====');

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#B94EA0" translucent={false} />
      
      {/* Enhanced Header with Gradient - Similar to ViewComp */}
      <LinearGradient
        colors={['#B94EA0', '#764ba2']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}
            activeOpacity={0.8}
          >
            <View style={styles.backButtonCircle}>
              <Icon name="arrow-back" size={24} color="#B94EA0" />
            </View>
          </TouchableOpacity>
          <Text style={styles.title}>Started Contests</Text>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      {/* Statistics Cards */}
      <Animated.View 
        style={[
          styles.statsContainer,
          {
            opacity: fadeAnim,
            transform: [{ scale: scaleAnim }]
          }
        ]}
      >
        <LinearGradient
          colors={['#10b981', '#059669']}
          style={styles.statsCard}
        >
          <Icon name="play-circle" size={28} color="#fff" />
          <View style={styles.statsContent}>
            <Text style={styles.statsNumber}>{activeCompetitions.length}</Text>
            <Text style={styles.statsLabel}>Live Contests</Text>
          </View>
        </LinearGradient>
        
        <LinearGradient
          colors={['#f59e0b', '#d97706']}
          style={styles.statsCard}
        >
          <Icon name="trophy" size={28} color="#fff" />
          <View style={styles.statsContent}>
            <Text style={styles.statsNumber}>{tournaments.length}</Text>
            <Text style={styles.statsLabel}>Mega Contests</Text>
          </View>
        </LinearGradient>


      </Animated.View>

      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        scrollEnabled={menuVisible ? false : true}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#B94EA0', '#764ba2']}
            tintColor="#B94EA0"
            progressBackgroundColor="#ffffff"
          />
        }>
        {categories && categories.length > 0 && (
          <Animated.View 
            style={[
              styles.filtersWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <LinearGradient
                  colors={['#3b82f6', '#2563eb']}
                  style={styles.sectionIcon}>
                  <Icon name="filter" size={16} color="#fff" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Filters</Text>
              </View>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.filterScroller}>
              {categories.map((tag, index) => (
                <TouchableOpacity
                  onPress={() => filterApply(tag.id)}
                  key={tag.id}
                  style={styles.filterTagContainer}
                  activeOpacity={0.8}>
                  <LinearGradient
                    colors={tag.isActive 
                      ? ['#B94EA0', '#764ba2'] 
                      : ['rgba(255,255,255,0.95)', 'rgba(248,249,250,0.95)']
                    }
                    style={styles.filterTag}>
                    <Text
                      style={[
                        styles.filterTagText,
                        {color: tag.isActive ? 'white' : '#B94EA0'},
                      ]}>
                      {tag.name}
                    </Text>
                  </LinearGradient>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>
        )}

        <Modal
          visible={isModalVisible}
          onRequestClose={onClose}
          transparent={true}
          animationType="slide">
          <View style={styles.modalContainer}>
            <View style={styles.modalContent}>
              <FlatList
                data={categories}
                numColumns={numColumns}
                keyExtractor={item => item.id.toString()}
                renderItem={renderCategory}
                contentContainerStyle={styles.grid}
                key={numColumns} // Add key prop here to force re-render when columns change
              />
              <View style={styles.buttons}>
                <TouchableOpacity
                  onPress={toggleColumns}
                  style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>Grid Change</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {!loading &&
          banners.length === 0 &&
          activeCompetitions.length === 0 &&
          tournaments.length === 0 && (
            <Animated.View
              style={[
                styles.emptyStateContainer,
                {
                  opacity: fadeAnim,
                  transform: [{ scale: scaleAnim }]
                }
              ]}>
              <LinearGradient
                colors={['rgba(255,255,255,0.95)', 'rgba(248,249,250,0.95)']}
                style={styles.emptyStateCard}>
                <View style={styles.emptyIconWrapper}>
                  <LinearGradient
                    colors={['#B94EA0', '#764ba2']}
                    style={styles.emptyIconContainer}>
                    <Icon name="trophy-outline" size={50} color="#fff" />
                  </LinearGradient>
                </View>
                <Text style={styles.emptyTitle}>No Active Contests</Text>
                <Text style={styles.emptyText}>
                  There are no live competitions at the moment.{"\n"}Check back later for exciting contests!
                </Text>
                <TouchableOpacity 
                  style={styles.refreshButton}
                  onPress={onRefresh}
                  activeOpacity={0.8}>
                  <LinearGradient
                    colors={['#B94EA0', '#764ba2']}
                    style={styles.refreshGradient}>
                    <Icon name="refresh" size={20} color="#fff" />
                    <Text style={styles.refreshText}>Refresh</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </Animated.View>
          )}
        {activeCompetitions.length > 0 && (
          <Animated.View 
            style={[
              styles.competitionsWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <LinearGradient
                  colors={['#10b981', '#059669']}
                  style={styles.sectionIcon}>
                  <Icon name="play-circle" size={16} color="#fff" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Live Competitions</Text>
              </View>
              {activeCompetitions.length > 5 && (
                <TouchableOpacity 
                  onPress={() => navigation.navigate('LiveComps')}
                  style={styles.seeMoreButton}>
                  <Text style={styles.seeMoreText}>See more</Text>
                  <Icon name="chevron-forward" size={16} color="#B94EA0" />
                </TouchableOpacity>
              )}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={styles.competitionScroller}
              contentContainerStyle={styles.competitionScrollerContent}>
              {activeCompetitions.slice(0, 10).map((competition, index) => (
                <AnimatedCompetitionItem 
                  key={competition.id} 
                  competition={competition} 
                  index={index} 
                />
              ))}
            </ScrollView>
          </Animated.View>
        )}
        {tournaments.length > 0 && (
          <Animated.View 
            style={[
              styles.tournamentsWrapper,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }]
              }
            ]}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <LinearGradient
                  colors={['#f59e0b', '#d97706']}
                  style={styles.sectionIcon}>
                  <Icon name="trophy" size={16} color="#fff" />
                </LinearGradient>
                <Text style={styles.sectionTitle}>Mega Contests</Text>
              </View>
              {tournaments.length > 5 && (
                <TouchableOpacity 
                  onPress={() => navigation.navigate('AllTournaments', { categoryId: currentCate })}
                  style={styles.seeMoreButton}>
                  <Text style={styles.seeMoreText}>See more</Text>
                  <Icon name="chevron-forward" size={16} color="#B94EA0" />
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.tournamentsContainer}>
              {tournaments.slice(0, 10).map((comp, index) => (
                <AnimatedTournamentItem 
                  key={index} 
                  comp={comp} 
                  index={index} 
                />
              ))}
            </View>
          </Animated.View>
        )}
        
    


      </ScrollView>
      
      {/* Enhanced Loading Modal */}
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(248,249,250,0.95)']}
            style={styles.loaderCard}
          >
            <View style={styles.loaderIconContainer}>
              <LinearGradient
                colors={['#B94EA0', '#764ba2']}
                style={styles.loaderIcon}
              >
                <ActivityIndicator size="large" color="#fff" />
              </LinearGradient>
            </View>
            <Text style={styles.loaderText}>Loading contests...</Text>
            <Text style={styles.loaderSubtext}>Please wait a moment</Text>
          </LinearGradient>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flexGrow: 1,
    paddingBottom: 30,
    paddingTop: 10,
  },
  
  // Enhanced Header Styles (similar to ViewComp.js)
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

  // Statistics Cards
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginVertical: 20,
    gap: 10,
    flexWrap: 'wrap',
  },
  statsCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 15,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
    gap: 12,
  },
  statsContent: {
    flex: 1,
    alignItems: 'flex-start',
  },
  statsNumber: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
  },
  statsLabel: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
    marginTop: 2,
  },

  // Section Headers
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  sectionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
  },
  seeMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  seeMoreText: {
    fontSize: 14,
    color: '#B94EA0',
    fontWeight: '600',
  },

  // Menu Styles (updated)
  menu: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: '75%',
    height: '100%',
    backgroundColor: '#B94EA0',
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 10,
    zIndex: 1000,
  },
  menuContainer: {
    marginTop: 50,
  },
  logoContainer: {
    width: '100%',
    paddingBottom: 20,
    borderBottomWidth: 2,
    borderBottomColor: '#fff',
    alignItems: 'center',
  },
  logo: {
    width: 80,
    height: 80,
    marginBottom: 10,
  },
  menuItemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 10,
    borderRadius: 10,
    marginVertical: 5,
  },
  menuItem: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '500',
    marginLeft: 15,
  },

  // Modern Filters Section
  filtersWrapper: {
    marginTop: 25,
    marginBottom: 35,
    paddingHorizontal: 20,
    paddingBottom: 10,
  },
  filterScroller: {
    flexDirection: 'row',
    paddingVertical: 8,
    paddingBottom: 20,
    paddingTop: 5,
  },
  filterTagContainer: {
    marginHorizontal: 6,
    marginBottom: 8,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 3,
  },
  filterTag: {
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  filterTagText: {
    fontSize: 14,
    fontWeight: '600',
  },
  // Modern Competitions Section
  competitionsWrapper: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  competitionScroller: {
    flexDirection: 'row',
  },
  competitionScrollerContent: {
    paddingHorizontal: 5,
  },
  
  // Competition Card Styles
  competitionCard: {
    width: 120,
    marginHorizontal: 8,
    borderRadius: 15,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  competitionCardGradient: {
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  competitionImage: {
    width: '100%',
    height: 120,
    borderRadius: 15,
    backgroundColor: '#f0f0f0',
  },
  statusBadge: {
    position: 'absolute',
    top: 8,
    left: 8,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  videoIconContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  videoIconBackground: {
    width: 28,
    height: 28,
    borderRadius: 14,
    justifyContent: 'center',
    alignItems: 'center',
  },
  // Modern Tournaments Section
  tournamentsWrapper: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  tournamentsContainer: {
    gap: 16,
  },
  
  // Tournament Card Styles
  tournamentCard: {
    borderRadius: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  tournamentCardGradient: {
    borderRadius: 20,
    overflow: 'hidden',
    position: 'relative',
  },
  tournamentImage: {
    width: '100%',
    height: 220,
    resizeMode: 'cover',
    backgroundColor: '#f0f0f0',
  },
  tournamentOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 120,
    justifyContent: 'flex-end',
    padding: 20,
  },
  tournamentDetails: {
    gap: 12,
  },
  tournamentName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.7)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  tournamentInfo: {
    gap: 6,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
  },
  infoText: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.9)',
    fontWeight: '500',
  },
  megaBadge: {
    position: 'absolute',
    top: 15,
    right: 15,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 4,
  },
  megaBadgeText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  // Empty State Styles
  emptyStateContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 60,
  },
  emptyStateCard: {
    padding: 40,
    borderRadius: 25,
    alignItems: 'center',
    width: '100%',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 5,
  },
  emptyIconWrapper: {
    marginBottom: 24,
  },
  emptyIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 32,
    fontWeight: '500',
  },
  refreshButton: {
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    borderRadius: 25,
  },
  refreshGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 10,
  },
  refreshText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  
  // Upcoming Competition Item Styles (missing styles)
  upcomingCompetitionItem: {
    borderRadius: 15,
    marginHorizontal: 10,
    marginVertical: 8,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    backgroundColor: '#fff',
    overflow: 'hidden',
  },
  upcomingCompetitionImage: {
    width: '100%',
    height: 150,
    backgroundColor: '#f0f0f0',
  },
  
  // Image Placeholder Styles
  imagePlaceholder: {
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    borderWidth: 2,
    borderColor: '#e9ecef',
    borderStyle: 'dashed',
    gap: 8,
  },
  placeholderText: {
    fontSize: 12,
    color: '#B94EA0',
    fontWeight: '600',
  },

  // Videos Section Styles
  videosWrapper: {
    paddingHorizontal: 20,
    marginBottom: 25,
  },
  videosScroller: {
    flexDirection: 'row',
  },
  videosScrollerContent: {
    paddingHorizontal: 5,
  },
  
  // Video Card Styles
  videoCard: {
    width: 140,
    marginHorizontal: 8,
    borderRadius: 15,
    elevation: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  videoCardGradient: {
    borderRadius: 15,
    overflow: 'hidden',
    position: 'relative',
  },
  videoThumbnail: {
    width: '100%',
    height: 180,
    backgroundColor: '#f0f0f0',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 15,
  },
  videoPlaceholderText: {
    fontSize: 12,
    color: '#B94EA0',
    fontWeight: '600',
    marginTop: 8,
  },
  playIconOverlay: {
    position: 'absolute',
    top: '50%',
    left: '50%',
    transform: [{ translateX: -20 }, { translateY: -20 }],
  },
  playIconBackground: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoInfoOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    justifyContent: 'flex-end',
    padding: 12,
  },
  videoUsername: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
    marginBottom: 4,
  },
  videoStats: {
    flexDirection: 'row',
    gap: 12,
  },
  videoStat: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  videoStatText: {
    fontSize: 10,
    color: '#fff',
    fontWeight: '500',
  },

  // Enhanced Loading Modal
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(248, 249, 250, 0.95)',
  },
  loaderCard: {
    padding: 40,
    borderRadius: 25,
    alignItems: 'center',
    marginHorizontal: 40,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  loaderIconContainer: {
    marginBottom: 20,
  },
  loaderIcon: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loaderText: {
    fontSize: 18,
    color: '#2c3e50',
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 8,
  },
  loaderSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    fontWeight: '500',
  },

  // Modal Styles (Enhanced)
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
  },
  modalContent: {
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 25,
    alignItems: 'center',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    maxWidth: '90%',
    maxHeight: '80%',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  buttons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 15,
    marginTop: 20,
  },
  closeButton: {
    paddingVertical: 12,
    paddingHorizontal: 25,
    backgroundColor: '#B94EA0',
    borderRadius: 25,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#B94EA0',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  closeButtonText: {
    fontSize: 14,
    color: 'white',
    fontWeight: '600',
  },
});

export default StartedContests;
