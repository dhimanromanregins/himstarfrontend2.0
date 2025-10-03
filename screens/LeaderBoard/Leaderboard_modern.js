import React, {useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  SafeAreaView,
  StatusBar,
  ToastAndroid,
  Animated,
  Easing,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import {getLeaderBoard} from '../../actions/ApiActions';
import {BASE_URL} from '../../actions/APIs';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {useFocusEffect} from '@react-navigation/native';

// Animated Leaderboard Item Component
const AnimatedLeaderboardItem = React.memo(({data, index, isCurrentUser = false}) => {
  const itemAnim = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    const timer = setTimeout(() => {
      Animated.timing(itemAnim, {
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
      style={[
        styles.leaderboardItem,
        isCurrentUser && styles.currentUserItem,
        {
          opacity: itemAnim,
          transform: [
            {
              scale: itemAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [0.8, 1],
              }),
            },
            {
              translateY: itemAnim.interpolate({
                inputRange: [0, 1],
                outputRange: [20, 0],
              }),
            },
          ],
        },
      ]}>
      <LinearGradient
        colors={isCurrentUser ? ['#667eea', '#764ba2'] : ['rgba(255,255,255,0.08)', 'rgba(255,255,255,0.02)']}
        style={styles.itemGradient}>
        <View style={styles.rankBadge}>
          <Text style={styles.rankText}>#{index + 1}</Text>
        </View>
        
        <View style={styles.userInfo}>
          <View style={styles.avatarContainer}>
            <LinearGradient
              colors={['#667eea', '#764ba2']}
              style={styles.avatarBorder}>
              <Image
                style={styles.avatar}
                source={data.profile_picture 
                  ? {uri: BASE_URL + data.profile_picture} 
                  : require('../../assets/images/dp.png')
                }
              />
            </LinearGradient>
          </View>
          <Text style={[styles.username, isCurrentUser && styles.currentUserText]}>
            {data.username}
          </Text>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, isCurrentUser && styles.currentUserText]}>
              {data.likes || 0}
            </Text>
            <Text style={styles.statLabel}>Votes</Text>
          </View>
        </View>
      </LinearGradient>
    </Animated.View>
  );
});

const LeaderBoard = ({route, navigation}) => {
  const {compId} = route.params;
  const [leaderBoardData, setLeaderBoardData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [userdata, setUserdata] = useState({});
  const scrollY = useRef(new Animated.Value(0)).current;
  const headerOpacity = useRef(new Animated.Value(0)).current;

  // Animation for header fade in
  useEffect(() => {
    Animated.timing(headerOpacity, {
      toValue: 1,
      duration: 800,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, []);

  // Status bar management
  useFocusEffect(
    React.useCallback(() => {
      StatusBar.setBarStyle('light-content', true);
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor('transparent', true);
        StatusBar.setTranslucent(true);
      }
    }, [])
  );

  useEffect(() => {
    console.log('userdata>>>', userdata);
  }, [userdata]);

  const fetchLeaderBoard = async () => {
    const result = await getLeaderBoard(navigation, compId);
    if (result[0] === 200) {
      setLeaderBoardData(result[1]);
    } else {
      ToastAndroid.show('Something went wrong', ToastAndroid.SHORT);
      navigation.goBack();
    }
    setLoading(false);
  };

  useEffect(() => {
    console.log('leaderBoardData***', leaderBoardData);
    if (leaderBoardData.length > 0) {
      fetchSelf();
    }
  }, [leaderBoardData]);

  const fetchSelf = async () => {
    try {
      const username = await AsyncStorage.getItem('AuthUser');
      const result = leaderBoardData.filter(data => data.username === username);
      const userIndex = leaderBoardData.findIndex(
        user => user.username === username,
      );
      console.log('result>>>>>', result);
      if (result.length > 0) {
        const data = result[0];
        data['userIndex'] = userIndex;
        setUserdata(data);
      }
    } catch (err) {
      console.log('Error:', err);
    }
  };

  useEffect(() => {
    fetchLeaderBoard();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
      {/* Modern Gradient Header */}
      <Animated.View style={[styles.headerContainer, { opacity: headerOpacity }]}>
        <LinearGradient
          colors={['#667eea', '#764ba2', '#f093fb']}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 1}}
          style={styles.headerGradient}>
          
          {/* Back Button */}
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backButton}>
            <LinearGradient
              colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
              style={styles.backButtonGradient}>
              <Icon name="arrow-back" size={24} color="white" />
            </LinearGradient>
          </TouchableOpacity>
          
          {/* Title */}
          <View style={styles.titleContainer}>
            <Text style={styles.headerTitle}>Leaderboard</Text>
            <Text style={styles.headerSubtitle}>Competition Rankings</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {loading ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#667eea" />
          <Text style={styles.loadingText}>Loading rankings...</Text>
        </View>
      ) : (
        <ScrollView 
          style={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
          onScroll={Animated.event(
            [{nativeEvent: {contentOffset: {y: scrollY}}}],
            {useNativeDriver: false}
          )}>
          
          {/* Top 3 Podium */}
          {leaderBoardData.length > 0 && (
            <View style={styles.podiumContainer}>
              <LinearGradient
                colors={['rgba(255,255,255,0.1)', 'rgba(255,255,255,0.05)']}
                style={styles.podiumCard}>
                <Text style={styles.podiumTitle}>🏆 Top Champions</Text>
                
                <View style={styles.podiumRanks}>
                  {/* Second Place */}
                  {leaderBoardData.length > 1 && (
                    <View style={[styles.podiumItem, styles.secondPlace]}>
                      <View style={styles.podiumBadge}>
                        <Text style={styles.podiumBadgeText}>2</Text>
                      </View>
                      <LinearGradient
                        colors={['#ffeaa7', '#fdcb6e']}
                        style={styles.podiumAvatarBorder}>
                        <Image
                          style={styles.podiumAvatar}
                          source={leaderBoardData[1].profile_picture 
                            ? {uri: BASE_URL + leaderBoardData[1].profile_picture} 
                            : require('../../assets/images/dp.png')
                          }
                        />
                      </LinearGradient>
                      <Text style={styles.podiumUsername}>{leaderBoardData[1].username}</Text>
                      <Text style={styles.podiumVotes}>{leaderBoardData[1].likes} votes</Text>
                    </View>
                  )}
                  
                  {/* First Place */}
                  <View style={[styles.podiumItem, styles.firstPlace]}>
                    <View style={styles.podiumBadge}>
                      <Text style={styles.podiumBadgeText}>1</Text>
                    </View>
                    <LinearGradient
                      colors={['#fd79a8', '#fdcb6e']}
                      style={styles.podiumAvatarBorder}>
                      <Image
                        style={styles.podiumAvatar}
                        source={leaderBoardData[0].profile_picture 
                          ? {uri: BASE_URL + leaderBoardData[0].profile_picture} 
                          : require('../../assets/images/dp.png')
                        }
                      />
                    </LinearGradient>
                    <Text style={styles.podiumUsername}>{leaderBoardData[0].username}</Text>
                    <Text style={styles.podiumVotes}>{leaderBoardData[0].likes} votes</Text>
                  </View>
                  
                  {/* Third Place */}
                  {leaderBoardData.length > 2 && (
                    <View style={[styles.podiumItem, styles.thirdPlace]}>
                      <View style={styles.podiumBadge}>
                        <Text style={styles.podiumBadgeText}>3</Text>
                      </View>
                      <LinearGradient
                        colors={['#74b9ff', '#0984e3']}
                        style={styles.podiumAvatarBorder}>
                        <Image
                          style={styles.podiumAvatar}
                          source={leaderBoardData[2].profile_picture 
                            ? {uri: BASE_URL + leaderBoardData[2].profile_picture} 
                            : require('../../assets/images/dp.png')
                          }
                        />
                      </LinearGradient>
                      <Text style={styles.podiumUsername}>{leaderBoardData[2].username}</Text>
                      <Text style={styles.podiumVotes}>{leaderBoardData[2].likes} votes</Text>
                    </View>
                  )}
                </View>
              </LinearGradient>
            </View>
          )}

          {/* Current User Card */}
          {userdata.username && (
            <View style={styles.currentUserContainer}>
              <Text style={styles.sectionTitle}>Your Position</Text>
              <AnimatedLeaderboardItem 
                data={userdata} 
                index={userdata.userIndex} 
                isCurrentUser={true} 
              />
            </View>
          )}

          {/* Full Leaderboard */}
          <View style={styles.fullLeaderboardContainer}>
            <Text style={styles.sectionTitle}>All Rankings</Text>
            {leaderBoardData.map((data, index) => {
              if (data.username !== userdata.username) {
                return (
                  <AnimatedLeaderboardItem 
                    key={data.username || index}
                    data={data} 
                    index={index} 
                    isCurrentUser={false} 
                  />
                );
              }
              return null;
            })}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0D1421',
  },
  headerContainer: {
    paddingTop: StatusBar.currentHeight || 0,
  },
  headerGradient: {
    paddingVertical: 20,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    marginRight: 15,
  },
  backButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  titleContainer: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    fontFamily: 'DMSans-Bold',
  },
  headerSubtitle: {
    fontSize: 14,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
    fontFamily: 'DMSans-Regular',
  },
  scrollContainer: {
    flex: 1,
    backgroundColor: '#0D1421',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#0D1421',
  },
  loadingText: {
    color: 'white',
    marginTop: 10,
    fontSize: 16,
    fontFamily: 'DMSans-Medium',
  },
  podiumContainer: {
    margin: 20,
    marginTop: 10,
  },
  podiumCard: {
    borderRadius: 16,
    padding: 20,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  podiumTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
    textAlign: 'center',
    marginBottom: 20,
    fontFamily: 'DMSans-Bold',
  },
  podiumRanks: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: 200,
  },
  podiumItem: {
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 5,
  },
  firstPlace: {
    marginTop: 0,
  },
  secondPlace: {
    marginTop: 30,
  },
  thirdPlace: {
    marginTop: 45,
  },
  podiumBadge: {
    position: 'absolute',
    top: -5,
    right: 5,
    backgroundColor: '#667eea',
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  podiumBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  podiumAvatarBorder: {
    width: 60,
    height: 60,
    borderRadius: 30,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  podiumAvatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  podiumUsername: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
    marginTop: 8,
    textAlign: 'center',
    fontFamily: 'DMSans-Medium',
  },
  podiumVotes: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    marginTop: 4,
    fontFamily: 'DMSans-Regular',
  },
  currentUserContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 15,
    fontFamily: 'DMSans-Bold',
  },
  fullLeaderboardContainer: {
    marginHorizontal: 20,
    paddingBottom: 20,
  },
  leaderboardItem: {
    marginBottom: 12,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  currentUserItem: {
    borderColor: '#667eea',
    borderWidth: 2,
  },
  itemGradient: {
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  rankBadge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#667eea',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
  },
  rankText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  userInfo: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarContainer: {
    marginRight: 12,
  },
  avatarBorder: {
    width: 44,
    height: 44,
    borderRadius: 22,
    padding: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
  },
  username: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'DMSans-Medium',
  },
  currentUserText: {
    color: '#667eea',
  },
  statsContainer: {
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'DMSans-Bold',
  },
  statLabel: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: 12,
    marginTop: 2,
    fontFamily: 'DMSans-Regular',
  },
});

export default LeaderBoard;