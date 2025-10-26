import React, { useEffect, useState, useRef } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, RefreshControl, Modal, ActivityIndicator, Image, StatusBar, Platform, SafeAreaView, Animated, Easing, ScrollView } from "react-native";
import { useFocusEffect } from '@react-navigation/native';
import { myCompetitions } from "../../actions/ApiActions";
import { BASE_URL } from "../../actions/APIs";
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';

const MyCompetitions = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [competitions, setCompetitions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // Animation references for modern transitions
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.95)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;

  const fetchCompetitions = async () => {
    setLoading(true);
    setRefreshing(true);
    const result = await myCompetitions();
    if (result[0] === 200) {
      console.log(result[1], '----------')
      setCompetitions(result[1]);
      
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
    }
    setLoading(false);
    setRefreshing(false);
  };

  useEffect(() => {
    fetchCompetitions();
  }, []);

  // Fix status bar on screen focus
  useFocusEffect(
    React.useCallback(() => {
      StatusBar.setBarStyle('light-content');
      if (Platform.OS === 'android') {
        StatusBar.setBackgroundColor('#B94EA0');
        StatusBar.setTranslucent(false);
      }
    }, [])
  );

  const viewCompetition = (comp) => {
    console.log(comp, '55555555555555555555555')
    navigation.navigate('ViewComp', { compId: comp.id, compType: comp.competition_type });
  };

  // Animated Competition Item Component (similar to Profile.js)
  const AnimatedCompetitionItem = React.memo(({comp, index, onPress, imageUrl}) => {
    const animatedValue = useRef(new Animated.Value(0)).current;
    
    useEffect(() => {
      const timer = setTimeout(() => {
        Animated.timing(animatedValue, {
          toValue: 1,
          duration: 600,
          delay: index * 150,
          easing: Easing.out(Easing.back(1.1)),
          useNativeDriver: true,
        }).start();
      }, 100);
      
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
                outputRange: [0.9, 1],
              }),
            },
          ],
        }}>
        <TouchableOpacity
          onPress={() => (!comp.is_close ? onPress(comp) : null)}
          style={styles.competitionContainer}
          activeOpacity={comp.is_active ? 0.85 : 1}
        >
          <LinearGradient
            colors={['#ffffff', '#f8f9fa']}
            style={[styles.card, !comp.is_active && styles.inactiveCard]}
          >
            {/* Card Image */}
            <View style={styles.cardImageContainer}>
              <Image
                source={{ uri: imageUrl || 'https://via.placeholder.com/400x200.png?text=Competition+Image' }}
                style={[styles.cardImage, !comp.is_active && styles.inactiveImage]}
                onError={() => console.log('Image failed to load:', imageUrl)}
              />
              <LinearGradient
                colors={['transparent', 'rgba(0,0,0,0.8)']}
                style={styles.imageOverlay}
              >
                <View style={styles.statusContainer}>
                  <LinearGradient
                    colors={comp.is_active 
                      ? ['#4ade80', '#22c55e'] 
                      : comp.is_close 
                      ? ['#ef4444', '#dc2626'] 
                      : ['#f59e0b', '#d97706']
                    }
                    style={styles.statusBadge}
                  >
                    <Icon 
                      name={comp.is_active ? "checkmark-circle" : comp.is_close ? "close-circle" : "pause-circle"} 
                      size={16} 
                      color="#fff" 
                    />
                    <Text style={styles.statusText}>
                      {comp.is_active ? "ACTIVE" : comp.is_close ? "CLOSED" : "INACTIVE"}
                    </Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            </View>
            
            {/* Card Content */}
            <View style={styles.cardContent}>
              <Text style={styles.cardTitle} numberOfLines={2}>{comp.name}</Text>
              
              {/* Registration Details */}
              <View style={styles.detailsSection}>
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <LinearGradient
                      colors={['#10b981', '#059669']}
                      style={styles.iconContainer}
                    >
                      <Icon name="calendar" size={14} color="#fff" />
                    </LinearGradient>
                    <View style={styles.detailTextContainer}>
                      <Text style={styles.detailLabel}>Registration Start</Text>
                      <Text style={styles.detailValue}>{comp.registration_open_date}</Text>
                    </View>
                  </View>
                </View>
                
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <LinearGradient
                      colors={['#ef4444', '#dc2626']}
                      style={styles.iconContainer}
                    >
                      <Icon name="calendar" size={14} color="#fff" />
                    </LinearGradient>
                    <View style={styles.detailTextContainer}>
                      <Text style={styles.detailLabel}>Registration End</Text>
                      <Text style={styles.detailValue}>{comp.registration_close_date}</Text>
                    </View>
                  </View>
                </View>
                
                {/* Participants Info with Progress */}
                <View style={styles.participantSection}>
                  <View style={styles.participantHeader}>
                    <LinearGradient
                      colors={['#3b82f6', '#2563eb']}
                      style={styles.iconContainer}
                    >
                      <Icon name="people" size={14} color="#fff" />
                    </LinearGradient>
                    <Text style={styles.participantLabel}>Participants</Text>
                    <Text style={styles.participantCount}>
                      {comp.max_participants - comp.remaining_slots}/{comp.max_participants}
                    </Text>
                  </View>
                  
                  <View style={styles.progressBarContainer}>
                    <View style={styles.progressBar}>
                      <LinearGradient
                        colors={['#B94EA0', '#764ba2']}
                        style={[styles.progressFill, {
                          width: `${((comp.max_participants - comp.remaining_slots) / comp.max_participants) * 100}%`
                        }]}
                      />
                    </View>
                    <Text style={styles.progressText}>
                      {comp.remaining_slots} slots remaining
                    </Text>
                  </View>
                </View>
              </View>
            </View>
            
            {/* Inactive Overlay */}
            {comp.is_close && (
              <View style={styles.closedOverlay}>
                <LinearGradient
                  colors={['rgba(0,0,0,0.85)', 'rgba(0,0,0,0.95)']}
                  style={styles.closedGradient}
                >
                  <LinearGradient
                    colors={['#ef4444', '#dc2626']}
                    style={styles.closedIconContainer}
                  >
                    <Icon name="lock-closed" size={24} color="#fff" />
                  </LinearGradient>
                  <Text style={styles.closedText}>Competition Closed</Text>
                  <Text style={styles.closedSubtext}>Registration has ended</Text>
                </LinearGradient>
              </View>
            )}
          </LinearGradient>
        </TouchableOpacity>
      </Animated.View>
    );
  });

  const renderCompetitions = ({ item: comp, index }) => {
    // Construct image URL properly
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
    }

    // Debug logging
    console.log('Competition Image URL:', imageUrl);
    console.log('Banner Image:', comp?.banner_image);
    console.log('File URI:', comp?.file_uri);

    return <AnimatedCompetitionItem comp={comp} index={index} onPress={viewCompetition} imageUrl={imageUrl} />;
  };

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
          <Text style={styles.title}>My Competitions</Text>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView 
        style={styles.container}
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={fetchCompetitions}
            colors={['#B94EA0', '#764ba2']}
            tintColor="#B94EA0"
            progressBackgroundColor="#ffffff"
          />
        }
      >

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
          colors={['#667eea', '#764ba2']}
          style={styles.statsCard}
        >
          <Icon name="trophy-outline" size={28} color="#fff" />
          <View style={styles.statsContent}>
            <Text style={styles.statsNumber}>{competitions.length}</Text>
            <Text style={styles.statsLabel}>Total Contests</Text>
          </View>
        </LinearGradient>
        
        <LinearGradient
          colors={['#f093fb', '#f5576c']}
          style={styles.statsCard}
        >
          <Icon name="checkmark-circle-outline" size={28} color="#fff" />
          <View style={styles.statsContent}>
            <Text style={styles.statsNumber}>
              {competitions.filter(comp => comp.is_active).length}
            </Text>
            <Text style={styles.statsLabel}>Active</Text>
          </View>
        </LinearGradient>
      </Animated.View>

      {/* Content Container */}
      <Animated.View 
        style={[
          styles.contentContainer,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }]
          }
        ]}
      >
        {competitions.length > 0 ? (
          <FlatList
            data={competitions}
            renderItem={renderCompetitions}
            keyExtractor={(item, index) => index.toString()}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
            scrollEnabled={false}
          />
        ) : (
          <View style={styles.noCompetitionsContainer}>
            <LinearGradient
              colors={['rgba(255,255,255,0.95)', 'rgba(248,249,250,0.95)']}
              style={styles.emptyStateCard}
            >
              <View style={styles.emptyIconWrapper}>
                <LinearGradient
                  colors={['#B94EA0', '#764ba2']}
                  style={styles.emptyIconContainer}
                >
                  <Icon name="trophy-outline" size={50} color="#fff" />
                </LinearGradient>
              </View>
              <Text style={styles.emptyTitle}>No Competitions Yet</Text>
              <Text style={styles.emptyText}>
                You haven't joined any contests yet.{"\n"}Start participating and showcase your skills!
              </Text>
              <TouchableOpacity 
                style={styles.exploreButton}
                onPress={() => navigation.navigate('Home')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#B94EA0', '#764ba2']}
                  style={styles.exploreGradient}
                >
                  <Icon name="search" size={20} color="#fff" />
                  <Text style={styles.exploreText}>Explore Competitions</Text>
                </LinearGradient>
              </TouchableOpacity>
            </LinearGradient>
          </View>
        )}
      </Animated.View>
      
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
            <Text style={styles.loaderText}>Loading competitions...</Text>
            <Text style={styles.loaderSubtext}>Please wait a moment</Text>
          </LinearGradient>
        </View>
      </Modal>
      </ScrollView>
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
    paddingTop: 20,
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
  
  // Statistics Cards (new feature)
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginHorizontal: 20,
    marginBottom: 25,
    gap: 15,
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
  
  // Content Container
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  
  // List Styles
  listContainer: {
    paddingBottom: 20,
  },
  
  // Modern Competition Card Design (enhanced)
  competitionContainer: {
    marginBottom: 20,
    borderRadius: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  inactiveCard: {
    opacity: 0.75,
  },
  
  // Card Image Section
  cardImageContainer: {
    position: 'relative',
    height: 220,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  inactiveImage: {
    opacity: 0.6,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
    justifyContent: 'flex-end',
    paddingHorizontal: 20,
    paddingBottom: 15,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 6,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  statusText: {
    fontSize: 12,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  
  // Card Content
  cardContent: {
    padding: 20,
    backgroundColor: '#fff',
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 20,
    lineHeight: 26,
  },
  
  // Details Section (enhanced)
  detailsSection: {
    gap: 16,
  },
  detailRow: {
    marginBottom: 4,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  detailTextContainer: {
    flex: 1,
  },
  detailLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '600',
    marginBottom: 2,
  },
  detailValue: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '500',
  },
  
  // Participant Section (enhanced)
  participantSection: {
    marginTop: 8,
  },
  participantHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  participantLabel: {
    fontSize: 14,
    color: '#374151',
    fontWeight: '600',
    flex: 1,
  },
  participantCount: {
    fontSize: 14,
    color: '#3b82f6',
    fontWeight: 'bold',
  },
  progressBarContainer: {
    gap: 8,
  },
  progressBar: {
    height: 8,
    backgroundColor: 'rgba(185, 78, 160, 0.15)',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
    textAlign: 'center',
  },
  
  // Closed Overlay (enhanced)
  closedOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 20,
    overflow: 'hidden',
  },
  closedGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: 16,
  },
  closedIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  closedText: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  closedSubtext: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    textAlign: 'center',
  },
  
  // Empty State (enhanced)
  noCompetitionsContainer: {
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
  exploreButton: {
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    borderRadius: 25,
  },
  exploreGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 25,
    gap: 10,
  },
  exploreText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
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
});

export default MyCompetitions;