import React, { useEffect, useState } from "react";
import { View, Text, TouchableOpacity, StyleSheet, FlatList, RefreshControl, Modal, ActivityIndicator, Image, StatusBar, Platform, SafeAreaView } from "react-native";
import { useFocusEffect } from '@react-navigation/native';
import { myCompetitions } from "../../actions/ApiActions";
import { BASE_URL } from "../../actions/APIs";
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';

const MyCompetitions = ({ navigation }) => {
  const [loading, setLoading] = useState(true);
  const [competitions, setCompetitions] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchCompetitions = async () => {
    setLoading(true);
    setRefreshing(true);
    const result = await myCompetitions();
    if (result[0] === 200) {
      console.log(result[1], '----------')
      setCompetitions(result[1]);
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

  const renderCompetitions = ({ item: comp }) => {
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

    return (
      <TouchableOpacity
        onPress={() => (!comp.is_close ? viewCompetition(comp) : null)}
        style={styles.competitionContainer}
        activeOpacity={comp.is_active ? 0.8 : 1}
      >
        <View style={styles.cardContainer}>
          <LinearGradient
            colors={comp.is_active 
              ? ['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)'] 
              : ['rgba(255,255,255,0.7)', 'rgba(255,255,255,0.6)']
            }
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
                colors={['transparent', 'rgba(0,0,0,0.7)']}
                style={styles.imageOverlay}
              >
                <View style={styles.statusContainer}>
                  <View style={styles.statusBadge}>
                    <Icon 
                      name={comp.is_active ? "play-circle" : comp.is_close ? "cancel" : "pause-circle"} 
                      size={14} 
                      color="#fff" 
                    />
                    <Text style={styles.statusText}>
                      {comp.is_active ? "ACTIVE" : comp.is_close ? "CLOSED" : "INACTIVE"}
                    </Text>
                  </View>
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
                    <Icon name="event-available" size={16} color="#2ecc71" />
                    <Text style={styles.detailLabel}>Start:</Text>
                    <Text style={styles.detailValue}>{comp.registration_open_date}</Text>
                  </View>
                </View>
                
                <View style={styles.detailRow}>
                  <View style={styles.detailItem}>
                    <Icon name="event-busy" size={16} color="#e74c3c" />
                    <Text style={styles.detailLabel}>End:</Text>
                    <Text style={styles.detailValue}>{comp.registration_close_date}</Text>
                  </View>
                </View>
                
                <View style={styles.participantInfo}>
                  <View style={styles.participantItem}>
                    <Icon name="people" size={16} color="#3498db" />
                    <Text style={styles.participantText}>
                      {comp.remaining_slots}/{comp.max_participants} slots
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
                  </View>
                </View>
              </View>
            </View>
            
            {/* Inactive Overlay */}
            {comp.is_close && (
              <View style={styles.closedOverlay}>
                <LinearGradient
                  colors={['rgba(0,0,0,0.8)', 'rgba(0,0,0,0.9)']}
                  style={styles.closedGradient}
                >
                  <Icon name="lock" size={32} color="#fff" />
                  <Text style={styles.closedText}>Competition Closed</Text>
                </LinearGradient>
              </View>
            )}
          </LinearGradient>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#B94EA0" translucent={false} />
      
      {/* Modern Gradient Header */}
      <LinearGradient
        colors={['#B94EA0', '#764ba2']}
        style={styles.header}
        start={{x: 0, y: 0}}
        end={{x: 1, y: 1}}
      >
        <View style={styles.headerContent}>
          <TouchableOpacity 
            style={styles.backButton} 
            onPress={() => navigation.goBack()}
            activeOpacity={0.7}
          >
            <View style={styles.backButtonCircle}>
              <Icon name="arrow-back" size={24} color="#B94EA0" />
            </View>
          </TouchableOpacity>
          
          <View style={styles.headerTitleContainer}>
            <Text style={styles.headerTitle}>My Competitions</Text>
            <Text style={styles.headerSubtitle}>Your registered events</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Icon name="emoji-events" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      {/* Content Container */}
      <View style={styles.contentContainer}>
        <FlatList
          data={competitions}
          renderItem={renderCompetitions}
          keyExtractor={(item, index) => index.toString()}
          contentContainerStyle={competitions.length ? styles.listContainer : styles.emptyListContainer}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.noCompetitionsContainer}>
              <LinearGradient
                colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
                style={styles.emptyStateCard}
              >
                <Icon name="inbox" size={80} color="#B94EA0" style={styles.emptyIcon} />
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
                    <Icon name="explore" size={20} color="#fff" />
                    <Text style={styles.exploreText}>Explore Competitions</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </LinearGradient>
            </View>
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={fetchCompetitions}
              colors={['#B94EA0', '#764ba2']}
              tintColor="#B94EA0"
            />
          }
        />
      </View>
      
      {/* Loading Modal */}
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.1)', 'rgba(118, 75, 162, 0.1)']}
            style={styles.loaderCard}
          >
            <ActivityIndicator size="large" color='#B94EA0' />
            <Text style={styles.loaderText}>Loading competitions...</Text>
          </LinearGradient>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#B94EA0',
  },
  
  // Modern Header Styles (from Profile.js pattern)
  header: {
    paddingTop: 0,
    paddingBottom: 0,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 15,
    minHeight: 60,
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
  },
  headerTitleContainer: {
    flex: 1,
    alignItems: 'center',
    marginHorizontal: 15,
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  headerSubtitle: {
    fontSize: 12,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginTop: 2,
  },
  headerRight: {
    width: 45,
    height: 45,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Content Container
  contentContainer: {
    flex: 1,
    paddingHorizontal: 16,
    paddingTop: 20,
    backgroundColor: '#f8f9fa',
    borderTopLeftRadius: 0,
    borderTopRightRadius: 0,
  },
  
  // List Styles
  listContainer: {
    paddingBottom: 30,
  },
  emptyListContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Modern Competition Card Design
  competitionContainer: {
    marginBottom: 16,
  },
  cardContainer: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  inactiveCard: {
    opacity: 0.8,
  },
  
  // Card Image Section
  cardImageContainer: {
    position: 'relative',
    height: 200,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  inactiveImage: {
    opacity: 0.7,
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 80,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 15,
    gap: 6,
  },
  statusText: {
    fontSize: 11,
    color: '#fff',
    fontWeight: 'bold',
    letterSpacing: 0.5,
  },
  
  // Card Content
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 16,
    lineHeight: 22,
  },
  
  // Details Section
  detailsSection: {
    gap: 12,
  },
  detailRow: {
    marginBottom: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailLabel: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '600',
    minWidth: 40,
  },
  detailValue: {
    fontSize: 13,
    color: '#374151',
    fontWeight: '500',
    flex: 1,
  },
  
  // Participant Info
  participantInfo: {
    marginTop: 8,
  },
  participantItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  participantText: {
    fontSize: 13,
    color: '#3498db',
    fontWeight: '600',
  },
  progressBarContainer: {
    marginTop: 4,
  },
  progressBar: {
    height: 6,
    backgroundColor: 'rgba(185, 78, 160, 0.2)',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  
  // Closed Overlay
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
    gap: 12,
  },
  closedText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
    textAlign: 'center',
  },
  
  // Empty State
  noCompetitionsContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyStateCard: {
    padding: 40,
    borderRadius: 25,
    alignItems: 'center',
    width: '100%',
  },
  emptyIcon: {
    opacity: 0.6,
    marginBottom: 24,
  },
  emptyTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: 30,
  },
  exploreButton: {
    marginTop: 10,
  },
  exploreGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 25,
    gap: 8,
  },
  exploreText: {
    fontSize: 16,
    color: '#fff',
    fontWeight: '600',
  },
  
  // Loading Modal
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.3)',
  },
  loaderCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    marginHorizontal: 40,
  },
  loaderText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
  },
});

export default MyCompetitions;