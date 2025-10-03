import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, TouchableOpacity, Image, ActivityIndicator, StatusBar, Platform } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useNavigation } from '@react-navigation/native';
import { getpastevents } from '../../actions/ApiActions';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import { BASE_URL } from '../../actions/APIs';

const PastEventsScreen = () => {
  const [tournaments, setTournaments] = useState([]);
  const [competitions, setCompetitions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('Tournaments'); // Default tab
  const navigation = useNavigation();

  const fetchPastEvents = async () => {
    try {
      const response = await getpastevents(navigation);
      setTournaments(response[1].past_tournaments);
      setCompetitions(response[1].past_competitions);
    } catch (error) {
      console.error('Error fetching data: ', error);
    } finally {
      setLoading(false);
    }
  };

  useFocusEffect(
    useCallback(() => {
      fetchPastEvents();
    }, [])
  );

  const viewCompetition = (comp) => {
    navigation.navigate('ViewComp', {
      compId: comp.id,
      compType: comp.competition_type,
    });
  };

  const renderCardItem = ({ item }) => (
    <TouchableOpacity onPress={() => viewCompetition(item)} key={item.id} activeOpacity={0.8}>
      <View style={styles.cardContainer}>
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
          style={styles.card}
        >
          {/* Card Image */}
          <View style={styles.cardImageContainer}>
            <Image 
              source={{ uri: BASE_URL + item.banner_image }} 
              style={styles.cardImage}
              onError={() => console.log('Image failed to load:', item.banner_image)}
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.6)']}
              style={styles.imageOverlay}
            >
              <View style={styles.statusBadge}>
                <Icon name="history" size={12} color="#fff" />
                <Text style={styles.statusText}>ENDED</Text>
              </View>
            </LinearGradient>
          </View>
          
          {/* Card Content */}
          <View style={styles.cardContent}>
            <Text style={styles.cardTitle}>{item.name}</Text>
            <Text style={styles.cardDescription} numberOfLines={2}>{item.description}</Text>
            
            {/* Card Details */}
            <View style={styles.cardDetails}>
              <View style={styles.detailItem}>
                <Icon name="event" size={16} color="#B94EA0" />
                <Text style={styles.detailText}>Ended: {new Date(item.end_date).toLocaleDateString()}</Text>
              </View>
              <View style={styles.detailItem}>
                <Icon name="monetization-on" size={16} color="#ff6b35" />
                <Text style={styles.prizeText}>Prize: {item.winning_price}</Text>
              </View>
            </View>
          </View>
        </LinearGradient>
      </View>
    </TouchableOpacity>
  );

  const renderNoData = (message) => (
    <View style={styles.noDataContainer}>
      <LinearGradient
        colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
        style={styles.noDataCard}
      >
        <Icon name="inbox" size={64} color="#B94EA0" style={styles.noDataIcon} />
        <Text style={styles.noDataTitle}>No Events Found</Text>
        <Text style={styles.noDataText}>{message}</Text>
        <Text style={styles.noDataSubtext}>Check back later for new events</Text>
      </LinearGradient>
    </View>
  );

  return (
    <View style={styles.container}>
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
            <Text style={styles.headerTitle}>Past Events</Text>
            <Text style={styles.headerSubtitle}>Your competition history</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Icon name="history" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      {/* Content Container */}
      <View style={styles.contentContainer}>
        {/* Modern Tab Container */}
        <View style={styles.tabSection}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
            style={styles.tabContainer}
          >
            <TouchableOpacity
              style={[styles.tab, activeTab === 'Tournaments' && styles.activeTab]}
              onPress={() => setActiveTab('Tournaments')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={activeTab === 'Tournaments' ? ['#B94EA0', '#764ba2'] : ['transparent', 'transparent']}
                style={styles.tabGradient}
              >
                <Icon 
                  name="emoji-events" 
                  size={18} 
                  color={activeTab === 'Tournaments' ? '#fff' : '#B94EA0'} 
                  style={styles.tabIcon}
                />
                <Text style={[styles.tabText, activeTab === 'Tournaments' && styles.activeTabText]}>
                  Tournaments
                </Text>
              </LinearGradient>
            </TouchableOpacity>
            
            <TouchableOpacity
              style={[styles.tab, activeTab === 'Competitions' && styles.activeTab]}
              onPress={() => setActiveTab('Competitions')}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={activeTab === 'Competitions' ? ['#B94EA0', '#764ba2'] : ['transparent', 'transparent']}
                style={styles.tabGradient}
              >
                <Icon 
                  name="sports-esports" 
                  size={18} 
                  color={activeTab === 'Competitions' ? '#fff' : '#B94EA0'} 
                  style={styles.tabIcon}
                />
                <Text style={[styles.tabText, activeTab === 'Competitions' && styles.activeTabText]}>
                  Competitions
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* Content Section */}
        {loading ? (
          <View style={styles.loadingContainer}>
            <LinearGradient
              colors={['rgba(185, 78, 160, 0.1)', 'rgba(118, 75, 162, 0.1)']}
              style={styles.loadingCard}
            >
              <ActivityIndicator size="large" color="#B94EA0" />
              <Text style={styles.loadingText}>Loading past events...</Text>
            </LinearGradient>
          </View>
        ) : activeTab === 'Tournaments' ? (
          tournaments.length > 0 ? (
            <FlatList
              data={tournaments}
              renderItem={renderCardItem}
              keyExtractor={(item) => item.id.toString()}
              contentContainerStyle={styles.listContainer}
              showsVerticalScrollIndicator={false}
            />
          ) : (
            renderNoData('No tournaments found')
          )
        ) : competitions.length > 0 ? (
          <FlatList
            data={competitions}
            renderItem={renderCardItem}
            keyExtractor={(item) => item.id.toString()}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
        ) : (
          renderNoData('No competitions found')
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  
  // Modern Header Styles (from Profile.js pattern)
  header: {
    paddingBottom: 5,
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
  },
  
  // Modern Tab Section
  tabSection: {
    marginBottom: 20,
  },
  tabContainer: {
    flexDirection: 'row',
    borderRadius: 25,
    padding: 4,
  },
  tab: {
    flex: 1,
    marginHorizontal: 2,
  },
  tabGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 20,
    gap: 8,
  },
  tabIcon: {
    opacity: 0.8,
  },
  tabText: {
    fontSize: 14,
    color: '#B94EA0',
    fontWeight: '600',
  },
  activeTabText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  
  // Loading State
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
  },
  
  // List Container
  listContainer: {
    paddingBottom: 30,
  },
  
  // Modern Card Design
  cardContainer: {
    marginBottom: 16,
  },
  card: {
    borderRadius: 20,
    overflow: 'hidden',
  },
  cardImageContainer: {
    position: 'relative',
    height: 180,
  },
  cardImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  imageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 60,
    justifyContent: 'flex-end',
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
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
  
  // Card Content
  cardContent: {
    padding: 16,
  },
  cardTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 12,
  },
  cardDetails: {
    gap: 8,
  },
  detailItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  detailText: {
    fontSize: 13,
    color: '#6B7280',
    fontWeight: '500',
  },
  prizeText: {
    fontSize: 13,
    color: '#ff6b35',
    fontWeight: 'bold',
  },
  
  // No Data State
  noDataContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  noDataCard: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
    width: '100%',
  },
  noDataIcon: {
    opacity: 0.6,
    marginBottom: 20,
  },
  noDataTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  noDataText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 4,
  },
  noDataSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default PastEventsScreen;
