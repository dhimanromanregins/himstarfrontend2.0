import React, { useState, useEffect, useCallback } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, FlatList, StatusBar, TouchableOpacity, Platform } from 'react-native';
import { contactUs } from '../../actions/ApiActions';
import { useFocusEffect } from '@react-navigation/native';
import moment from 'moment';
import { getqueries } from '../../actions/ApiActions';
import LinearGradient from 'react-native-linear-gradient';
import Icon from 'react-native-vector-icons/MaterialIcons';

const Contact = ({ navigation }) => {
  const [queries, setQueries] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchQueries = async () => {
      const result = await getqueries(navigation);
      if (result[0] === 200) {
        setQueries(result[1]);
      } else {
        ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
        navigation.goBack();
      }
      setLoading(false);
    };

  useFocusEffect(
    useCallback(() => {
        fetchQueries();
    }, [])
  );

  const getStatusColor = (status) => {
    switch (status) {
      case 'pending':
        return '#f39c12';
      case 'in_review':
        return '#e67e22';
      case 'completed':
        return '#2ecc71';
      default:
        return '#bdc3c7';
    }
  };

  const renderQueryItem = ({ item }) => (
    <View style={styles.cardContainer}>
      <LinearGradient
        colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
        style={[styles.card, { borderLeftColor: getStatusColor(item.status) }]}
      >
        {/* Card Header */}
        <View style={styles.cardHeader}>
          <View style={styles.cardHeaderLeft}>
            <Text style={styles.queryTitle}>{item.full_name}</Text>
            <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
              <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
            </View>
          </View>
          <Icon 
            name={item.status === 'completed' ? 'check-circle' : item.status === 'in_review' ? 'schedule' : 'pending'} 
            size={24} 
            color={getStatusColor(item.status)} 
          />
        </View>
        
        {/* Message Content */}
        <View style={styles.messageContainer}>
          <Text style={styles.queryMessage}>{item.message}</Text>
        </View>
        
        {/* Dates Section */}
        <View style={styles.datesContainer}>
          <View style={styles.dateItem}>
            <Icon name="access-time" size={16} color="#9CA3AF" />
            <Text style={styles.queryDate}>Created: {moment(item.created_at).format('MMM DD, YYYY hh:mm A')}</Text>
          </View>
          <View style={styles.dateItem}>
            <Icon name="update" size={16} color="#9CA3AF" />
            <Text style={styles.queryDate}>Updated: {moment(item.updated_at).format('MMM DD, YYYY hh:mm A')}</Text>
          </View>
        </View>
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
            <Text style={styles.headerTitle}>Query Status</Text>
            <Text style={styles.headerSubtitle}>Track your inquiries</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Icon name="help-outline" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      {/* Content Section */}
      <View style={styles.contentContainer}>
        {loading ? (
          <View style={styles.loadingContainer}>
            <LinearGradient
              colors={['rgba(185, 78, 160, 0.1)', 'rgba(118, 75, 162, 0.1)']}
              style={styles.loadingCard}
            >
              <ActivityIndicator size="large" color="#B94EA0" />
              <Text style={styles.loadingText}>Loading your queries...</Text>
            </LinearGradient>
          </View>
        ) : error ? (
          <View style={styles.errorContainer}>
            <LinearGradient
              colors={['rgba(255, 87, 108, 0.1)', 'rgba(255, 147, 251, 0.1)']}
              style={styles.errorCard}
            >
              <Icon name="error-outline" size={48} color="#ff5757" />
              <Text style={styles.errorText}>{error}</Text>
            </LinearGradient>
          </View>
        ) : queries.length === 0 ? (
          <View style={styles.emptyContainer}>
            <LinearGradient
              colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
              style={styles.emptyCard}
            >
              <Icon name="inbox" size={64} color="#B94EA0" style={styles.emptyIcon} />
              <Text style={styles.emptyTitle}>No Queries Found</Text>
              <Text style={styles.emptySubtitle}>You haven't submitted any queries yet</Text>
            </LinearGradient>
          </View>
        ) : (
          <FlatList
            data={queries}
            renderItem={renderQueryItem}
            keyExtractor={(item) => item?.id?.toString() || item?.full_name || 'unknown'}
            contentContainerStyle={styles.listContainer}
            showsVerticalScrollIndicator={false}
          />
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
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
  },
  
  // Error State
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  errorCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  errorText: {
    color: '#ff5757',
    fontSize: 16,
    textAlign: 'center',
    marginTop: 15,
    fontWeight: '500',
  },
  
  // Empty State
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  emptyCard: {
    padding: 40,
    borderRadius: 20,
    alignItems: 'center',
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    width: '100%',
  },
  emptyIcon: {
    opacity: 0.6,
    marginBottom: 20,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#7f8c8d',
    textAlign: 'center',
    lineHeight: 20,
  },
  
  // List Container
  listContainer: {
    paddingBottom: 20,
  },
  
  // Modern Card Design
  cardContainer: {
    marginBottom: 15,
  },
  card: {
    borderRadius: 20,
    padding: 20,
    borderLeftWidth: 6,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    marginHorizontal: 2,
  },
  
  // Card Header
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 15,
  },
  cardHeaderLeft: {
    flex: 1,
    marginRight: 10,
  },
  queryTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
  },
  statusBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  statusText: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#fff',
    letterSpacing: 0.5,
  },
  
  // Message Container
  messageContainer: {
    backgroundColor: 'rgba(185, 78, 160, 0.05)',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
  },
  queryMessage: {
    fontSize: 15,
    color: '#34495e',
    lineHeight: 22,
  },
  
  // Dates Container
  datesContainer: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.1)',
    paddingTop: 12,
    gap: 8,
  },
  dateItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  queryDate: {
    fontSize: 13,
    color: '#6C757D',
    fontWeight: '500',
  },
});

export default Contact;
