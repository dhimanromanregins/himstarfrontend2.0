// HomeOptimized.js - Alternative optimized version using the new caching system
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
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import Icon from 'react-native-vector-icons/Ionicons';
import PagerView from 'react-native-pager-view';
import { useMultiApiCache } from '../hooks/useApiCache';
import {
  getCategories,
  getBanners,
  getCompetitions,
  getTournaments,
} from '../../actions/ApiActions';
import {MainContext} from '../../others/MyContext';
import {BASE_URL} from '../../actions/APIs';
import Video from 'react-native-video';
import AsyncStorage from '@react-native-async-storage/async-storage';

const {width} = Dimensions.get('window');
const padding = 10;
const sliderWidth = width - padding * 2;
const itemWidth = sliderWidth - padding;

const HomeOptimized = ({navigation}) => {
  const [backPressedOnce, setBackPressedOnce] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const slideAnimation = useState(new Animated.Value(-300))[0];
  const [isModalVisible, setModalVisible] = useState(false);
  const [activeSlide, setActiveSlide] = useState(0);
  const [profileImage, setProfileImage] = useState(null);
  const [userName, setUserName] = useState('');
  const [currentCate, setCurrentCate] = useState(null);
  const [numColumns, setNumColumns] = useState(2);
  const {homeReload, setHomeReload} = useContext(MainContext);
  
  // Local state for UI data
  const [categories, setCategories] = useState([]);
  const [banners, setBanners] = useState([]);
  const [activeCompetitions, setActiveCompetitions] = useState([]);
  const [upcomingCompetitions, setUpcomingCompetitions] = useState([]);
  const [tournaments, setTournaments] = useState([]);
  
  // Debounce timer
  const debounceTimer = useRef(null);
  const pagerRef = useRef(null);
  
  // API configurations for caching
  const apiConfigs = [
    {
      name: 'categories',
      key: 'categories',
      apiCall: () => getCategories(navigation),
      options: {
        onSuccess: (data) => {
          const categoriesWithActive = data.map(cat => ({ ...cat, isActive: false }));
          setCategories(categoriesWithActive);
        }
      }
    },
    {
      name: 'banners', 
      key: 'banners',
      apiCall: () => getBanners(navigation),
      options: {
        onSuccess: (data) => {
          let bannersData = [];
          if (data && data.banners && Array.isArray(data.banners)) {
            bannersData = data.banners;
          } else if (data && Array.isArray(data)) {
            bannersData = data;
          }
          setBanners(bannersData);
        }
      }
    },
    {
      name: 'competitions',
      key: `competitions_${currentCate || ''}`,
      apiCall: () => getCompetitions(navigation, currentCate || ''),
      options: {
        onSuccess: (data) => {
          setActiveCompetitions(data.active || []);
          setUpcomingCompetitions(data.upcoming || []);
        }
      }
    },
    {
      name: 'tournaments',
      key: `tournaments_${currentCate || ''}`, 
      apiCall: () => getTournaments(navigation, currentCate || ''),
      options: {
        onSuccess: (data) => {
          setTournaments(data || []);
        }
      }
    }
  ];
  
  // Use the multi-API cache hook
  const {
    apis,
    globalLoading,
    hasErrors,
    fetchAll,
    refreshAll,
    clearAllCache
  } = useMultiApiCache(apiConfigs, {
    immediate: true,
    parallel: true
  });

  const fetchProfileImage = async () => {
    try {
      const image = await AsyncStorage.getItem('AuthImage');
      const name = await AsyncStorage.getItem('AuthName');
      
      setProfileImage(image && image.trim() ? image.trim() : null);
      setUserName(name && name.trim() ? name.trim() : 'Guest User');
    } catch (error) {
      console.log('Error fetching profile data:', error);
      setProfileImage(null);
      setUserName('Guest User');
    }
  };

  // Animations
  const waveAnim = useRef(new Animated.Value(0)).current;
  const opacityAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Animation loops
    Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.5,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 1,
          duration: 1000,
          easing: Easing.linear,
          useNativeDriver: true,
        }),
      ])
    ).start();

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
      return () => {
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

  // Handle home reload context
  useEffect(() => {
    if (homeReload) {
      refreshAll(); // Force refresh all APIs
      setHomeReload(false);
    }
  }, [homeReload, refreshAll, setHomeReload]);

  // Debounced filter apply
  const debouncedFilterApply = useCallback((id) => {
    if (debounceTimer.current) {
      clearTimeout(debounceTimer.current);
    }
    
    debounceTimer.current = setTimeout(() => {
      filterApply(id);
    }, 300);
  }, []);

  const filterApply = useCallback(async (id) => {
    const selectedCategory = categories.find(category => category.id === id);
    const newCategoryId = selectedCategory.isActive ? '' : id;
    
    // Update categories UI immediately
    const categoryUpdate = categories.map(category =>
      category.id === id
        ? {...category, isActive: !category.isActive}
        : {...category, isActive: false},
    );
    setCategories(categoryUpdate);
    const activeCategory = categoryUpdate.find(category => category.isActive);
    setCurrentCate(activeCategory ? activeCategory.id : null);
    setModalVisible(false);
    
    // Clear cache for category-dependent APIs and refetch
    clearAllCache();
    
    // Update API keys with new category and refetch
    setTimeout(() => {
      fetchAll(true); // Force refresh with new category
    }, 100);
  }, [categories, clearAllCache, fetchAll]);

  const toggleColumns = () => {
    setNumColumns(numColumns === 2 ? 3 : 2);
  };

  const toggleModal = () => setModalVisible(!isModalVisible);
  const onClose = () => setModalVisible(false);

  // Handle back button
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
    setMenuVisible(!menuVisible);
    Animated.timing(slideAnimation, {
      toValue: menuVisible ? -300 : 0,
      duration: 300,
      useNativeDriver: true,
    }).start();
  };

  const BannerItem = ({item, play}) => {
    const [isMuted, setIsMuted] = useState(true);
    const [isPlaying, setIsPlaying] = useState(false);
    const scaleAnim = useRef(new Animated.Value(1)).current;

    useEffect(() => {
      Animated.timing(scaleAnim, {
        toValue: play ? 1 : 0.95,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }, [play]);

    return (
      <Animated.View style={[styles.banner, {
        transform: [{ scale: scaleAnim }]
      }]}>
        {item?.media_type === 'banner' || !item?.media_type ? (
          <View style={styles.bannerImageContainer}>
            <Image
              source={{
                uri:
                  item?.banner_image && item?.banner_image.includes('media')
                    ? BASE_URL + item?.banner_image
                    : item?.file_uri || item?.banner_image,
              }}
              style={styles.bannerImage}
            />
            <View style={styles.bannerOverlay} />
          </View>
        ) : (
          <View style={styles.bannerVideoContainer}>
            <Video
              source={{
                uri:
                  item?.video_file && item?.video_file.includes('media')
                    ? BASE_URL + item?.video_file
                    : item?.file_uri,
              }}
              style={styles.bannerVideo}
              resizeMode="cover"
              muted={isMuted}
              repeat
              paused={!isPlaying}
              bufferConfig={{
                minBufferMs: 5000,
                maxBufferMs: 60000,
              }}
            />
            <TouchableOpacity
              style={styles.videoControlButton}
              onPress={() => setIsMuted(!isMuted)}>
              <Icon
                name={isMuted ? 'volume-mute' : 'volume-high'}
                size={20}
                color="white"
              />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.videoControlButton, {right: 10}]}
              onPress={() => setIsPlaying(!isPlaying)}>
              <Icon
                name={isPlaying ? 'pause' : 'play'}
                size={20}
                color="white"
              />
            </TouchableOpacity>
          </View>
        )}
      </Animated.View>
    );
  };

  const viewCompetition = comp => {
    navigation.navigate('ViewComp', {
      compId: comp.id,
      compType: comp.competition_type,
    });
  };

  const renderCompetition = competition => (
    <TouchableOpacity
      onPress={() => viewCompetition(competition)}
      key={competition.id}
      style={styles.upcomingCompetitionItem}
      activeOpacity={0.8}>
      <View style={styles.competitionCard}>
        <Image
          source={{
            uri:
              competition?.banner_image &&
              competition?.banner_image?.includes('media')
                ? BASE_URL + competition?.banner_image
                : competition?.file_uri,
          }}
          style={styles.upcomingCompetitionImage}
        />
        
        <View style={styles.competitionOverlay} />
        
        <View style={styles.slotsContainer}>
          <Text style={styles.upcomingCompetitionSlots}>
            {competition.remaining_slots}/{competition.max_participants}
          </Text>
        </View>

        <View style={styles.videoIconContainer}>
          <View style={styles.videoIconBg}>
            <Icon name="videocam" size={15} color="#fff" />
          </View>
        </View>

        <View style={styles.upcomingCompetitionDetails}>
          <Text style={styles.upcomingCompetitionDate} numberOfLines={2}>
            {competition.registration_open_date}
          </Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  const renderCategory = ({item}) => (
    <TouchableOpacity
      style={[
        styles.filterTag,
        {backgroundColor: item.isActive ? '#B94EA0' : 'white'},
      ]}
      onPress={() => debouncedFilterApply(item.id)}>
      <Text style={[
        styles.filterTagText,
        {color: item.isActive ? 'white' : '#B94EA0'},
      ]}>{item.name}</Text>
    </TouchableOpacity>
  );

  const navigateMenuOption = option => {
    toggleMenu();
    navigation.navigate(option);
  };

  const onRefresh = useCallback(async () => {
    await refreshAll(); // Force refresh all cached APIs
  }, [refreshAll]);

  return (
    <View style={styles.container}>
      {menuVisible && <TouchableOpacity style={styles.overlay} onPress={toggleMenu} activeOpacity={1} />}
      
      {/* Header and Menu - Same as original */}
      <View style={styles.menuProfile}>
        <TouchableOpacity style={styles.menuButton} onPress={toggleMenu}>
          <Icon name={'menu'} size={40} color="#fff" />
        </TouchableOpacity>
        
        <View style={styles.IconButton}>
          <Animated.Image 
            source={require('./../../assets/images/logo-without-shadow.png')} 
            style={[styles.logohimstar, {
              transform: [{
                scale: opacityAnim.interpolate({
                  inputRange: [0.5, 1],
                  outputRange: [0.95, 1],
                })
              }]
            }]} 
          />
        </View>
        
        <TouchableOpacity
          style={styles.profileButton}
          onPress={() => navigation.navigate('Profile')}>
          <View style={styles.profileImageContainer}>
            <Image
              source={
                profileImage && profileImage.trim()
                  ? {uri: BASE_URL + profileImage}
                  : require('./../../assets/images/dp.png')
              }
              style={styles.profilePicture}
            />
            <View style={styles.profileStatusIndicator} />
          </View>
        </TouchableOpacity>
      </View>

      {/* Sidebar Menu - Same as original */}
      {/* ... Sidebar content same as original ... */}

      <ScrollView
        scrollEnabled={menuVisible ? false : true}
        refreshControl={
          <RefreshControl
            refreshing={globalLoading}
            onRefresh={onRefresh}
            colors={['#B94EA0']}
          />
        }>

        {/* Filters */}
        {categories && categories.length > 0 && (
          <View style={styles.filtersWrapper}>
            <View style={styles.upcomingCompHead}>
              <Text style={styles.dataHeading}>Filters</Text>
              {categories.length > 4 && (
                <Text
                  onPress={toggleModal}
                  style={styles.upcomingMoreCompetition}>
                  See more...
                </Text>
              )}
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

        {/* Category Modal */}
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
                keyExtractor={(item) => item.id.toString()}
                renderItem={renderCategory}
                contentContainerStyle={styles.grid}
                key={numColumns}
              />
              <View style={styles.buttons}>
                <TouchableOpacity onPress={toggleColumns} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>Grid Change</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={onClose} style={styles.closeButton}>
                  <Text style={styles.closeButtonText}>Close</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* No Data Message */}
        {!globalLoading &&
          banners.length === 0 &&
          activeCompetitions.length === 0 &&
          upcomingCompetitions.length === 0 &&
          tournaments.length === 0 && (
            <View style={[styles.noData, {marginTop: categories.length === 0 ? 400 : 100}]}>
              <Text style={styles.noDataText}>No data available!</Text>
            </View>
          )}

        {/* Smart loading indicator for category filtering */}
        {(apis.competitions?.loading || apis.tournaments?.loading) && (
          <View style={styles.smartLoaderContainer}>
            <ActivityIndicator size="small" color="#fff" />
            <Text style={styles.smartLoadingText}>Updating content...</Text>
          </View>
        )}

        {/* Banners */}
        {banners && banners.length > 0 && (
          <View style={styles.bannerWrapper}>
            <PagerView
              style={styles.pagerView}
              ref={pagerRef}
              initialPage={0}
              onPageSelected={(e) => setActiveSlide(e.nativeEvent.position)}
            >
              {banners.map((item, index) => (
                <View key={index} style={styles.bannerContainer}>
                  <BannerItem item={item} play={index === activeSlide} />
                </View>
              ))}
            </PagerView>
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
        )}

        {/* Active Competitions */}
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

        {/* Upcoming Competitions */}
        {upcomingCompetitions.length > 0 && (
          <View style={[styles.upcomingCompetitionsWrapper, {marginTop: 10}]}>
            <View style={styles.upcomingCompHead}>
              <Text style={styles.dataHeading}>Upcoming Competitions</Text>
              {upcomingCompetitions.length > 5 && (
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

        {/* Tournaments */}
        {tournaments.length > 0 && (
          <View style={styles.tournamentsWrapper}>
            <Text style={styles.dataHeading}>Mega Contests</Text>

            {tournaments.slice(0, 10).map((comp, index) => (
              <TouchableOpacity
                onPress={() => viewCompetition(comp)}
                key={index}
                style={styles.tournaments}>
                <View>
                  <Image
                    source={{
                      uri:
                        comp?.banner_image &&
                        comp?.banner_image?.includes('media')
                          ? BASE_URL + comp?.banner_image
                          : comp?.file_uri,
                    }}
                    style={styles.tournamentImage}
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
            ))}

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

      {/* Floating Action Button */}
      <View style={styles.startbuttonview}>
        <TouchableOpacity 
          onPress={() => navigation.navigate('StartedContests')} 
          style={{ zIndex: 1 }}
          activeOpacity={0.8}>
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
            ]}>
            <Icon name="trophy-outline" size={32} color="#fff" />
          </Animated.View>
        </TouchableOpacity>
      </View>

      {/* Loading Modal - only show for initial load */}
      <Modal transparent={true} animationType="fade" visible={globalLoading && banners.length === 0}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#B94EA0" />
          <Text style={styles.loadingText}>Loading content...</Text>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  bannerWrapper: {
    marginVertical: 8,
    alignItems: 'center',
    height: 220,
  },
  pagerView: {
    flex: 1,
    width: sliderWidth,
    height: 200,
  },
  bannerContainer: {
    flex: 1,
    padding: 5,
  },
  pagination: {
    flexDirection: 'row',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  paginationDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginHorizontal: 4,
  },
  paginationDotActive: {
    backgroundColor: '#B94EA0',
  },
  paginationDotInactive: {
    backgroundColor: 'rgba(185, 78, 160, 0.3)',
  },
  startbuttonview: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    zIndex: 1000,
  },
  startedbutton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  loadingText: {
    color: '#B94EA0',
    fontSize: 16,
    fontWeight: '600',
    marginTop: 10,
  },
  smartLoadingText: {
    color: '#B94EA0',
    fontSize: 14,
    fontWeight: '500',
  },
});

export default HomeOptimized;