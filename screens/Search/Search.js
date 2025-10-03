import React, { useState, useCallback } from "react";
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator, StyleSheet, StatusBar, Platform, SafeAreaView } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import { useFocusEffect } from '@react-navigation/native';
import LinearGradient from 'react-native-linear-gradient';
import { fetchSpecificCompetition, profile } from "../../actions/ApiActions";


export default function Search({ navigation }) {
  const [query, setQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [results, setResults] = useState(null);
  const [error, setError] = useState(null);

  const resetStates = ()=>{
    setQuery('');
    setResults(null);
    setIsLoading(false);
    setError(null);
  };

  useFocusEffect(
      useCallback(() => {
        // Set status bar configuration
        StatusBar.setBarStyle('light-content');
        if (Platform.OS === 'android') {
          StatusBar.setBackgroundColor('#B94EA0');
          StatusBar.setTranslucent(false);
        }
        return () => {
          resetStates();
        };
      }, [])
  );

  const handleSearch = async () => {
    setIsLoading(true);
    setError(null);

    if (query.startsWith('COMP') || query.startsWith('TOUR')){
      const result = await fetchSpecificCompetition(navigation, query);
      console.log('result>>>>', result);
      if (result[0] === 200){
        navigation.navigate('ViewComp', { compId: result[1].id, compType: result[1].competition_type })
      }
      else{
        setError(true);
      }
    }
    else{
      const result = await profile(navigation, query);
      if (result[0] === 200){
        navigation.navigate('Profile', {username: query})
      }
      else{
        setError(true);
      }
    }
    setIsLoading(false);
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
            <Text style={styles.headerTitle}>Search</Text>
            <Text style={styles.headerSubtitle}>Find users & competitions</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Icon name="search" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      {/* Content Container */}
      <View style={styles.contentContainer}>
        {/* Modern Search Bar */}
        <View style={styles.searchSection}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
            style={styles.searchBarContainer}
          >
            <View style={styles.searchBar}>
              <Icon name="search" size={20} color="#B94EA0" style={styles.searchIcon} />
              <TextInput
                style={styles.input}
                placeholder="Search users or competitions (COMP001, TOUR001)"
                placeholderTextColor="#6B7280"
                value={query}
                onChangeText={setQuery}
                autoCapitalize="none"
              />
              <TouchableOpacity 
                style={[styles.searchButton, !query.trim() && styles.searchButtonDisabled]} 
                disabled={!query.trim()} 
                onPress={handleSearch}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={query.trim() ? ['#B94EA0', '#764ba2'] : ['#E5E7EB', '#E5E7EB']}
                  style={styles.searchButtonGradient}
                >
                  <Icon name="send" size={18} color={query.trim() ? "#fff" : "#9CA3AF"} />
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>

        {/* Search Instructions */}
        <View style={styles.instructionsContainer}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
            style={styles.instructionsCard}
          >
            <Icon name="info" size={20} color="#B94EA0" style={styles.infoIcon} />
            <View style={styles.instructionsContent}>
              <Text style={styles.instructionsTitle}>Search Tips:</Text>
              <Text style={styles.instructionsText}>• Enter username to find users</Text>
              <Text style={styles.instructionsText}>• Use COMP001, TOUR001 format for competitions</Text>
            </View>
          </LinearGradient>
        </View>

        {/* Content States */}
        <View style={styles.resultsContainer}>
          {/* Loading State */}
          {isLoading && (
            <View style={styles.loadingContainer}>
              <LinearGradient
                colors={['rgba(185, 78, 160, 0.1)', 'rgba(118, 75, 162, 0.1)']}
                style={styles.loadingCard}
              >
                <ActivityIndicator size="large" color="#B94EA0" />
                <Text style={styles.loadingText}>Searching...</Text>
              </LinearGradient>
            </View>
          )}

          {/* Error State */}
          {!isLoading && error && (
            <View style={styles.errorContainer}>
              <LinearGradient
                colors={['rgba(239, 68, 68, 0.05)', 'rgba(220, 38, 38, 0.05)']}
                style={styles.errorCard}
              >
                <Icon name="error" size={48} color="#EF4444" style={styles.errorIcon} />
                <Text style={styles.errorTitle}>No Results Found</Text>
                <Text style={styles.errorText}>Sorry, we couldn't find what you're looking for.</Text>
                <Text style={styles.errorSubtext}>Please check your search term and try again.</Text>
              </LinearGradient>
            </View>
          )}

          {/* Default State */}
          {!isLoading && !error && (
            <View style={styles.defaultContainer}>
              <LinearGradient
                colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
                style={styles.defaultCard}
              >
                <Icon name="search" size={80} color="#B94EA0" style={styles.defaultIcon} />
                <Text style={styles.defaultTitle}>Start Searching</Text>
                <Text style={styles.defaultText}>Enter a username or competition code to begin</Text>
              </LinearGradient>
            </View>
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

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
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  
  // Modern Search Section
  searchSection: {
    marginBottom: 20,
  },
  searchBarContainer: {
    borderRadius: 20,
    padding: 2,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  searchIcon: {
    opacity: 0.6,
  },
  input: {
    flex: 1,
    fontSize: 16,
    color: '#2c3e50',
    paddingVertical: 8,
  },
  searchButton: {
    borderRadius: 12,
  },
  searchButtonDisabled: {
    opacity: 0.6,
  },
  searchButtonGradient: {
    width: 36,
    height: 36,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  
  // Instructions Section
  instructionsContainer: {
    marginBottom: 20,
  },
  instructionsCard: {
    borderRadius: 15,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  infoIcon: {
    marginTop: 2,
    opacity: 0.8,
  },
  instructionsContent: {
    flex: 1,
  },
  instructionsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: 8,
  },
  instructionsText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 4,
  },
  
  // Results Container
  resultsContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  
  // Loading State
  loadingContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    minWidth: 200,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
  },
  
  // Error State
  errorContainer: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    width: '100%',
  },
  errorIcon: {
    opacity: 0.6,
    marginBottom: 20,
  },
  errorTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 8,
    textAlign: 'center',
  },
  errorText: {
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 4,
  },
  errorSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  
  // Default State
  defaultContainer: {
    alignItems: 'center',
    paddingVertical: 60,
  },
  defaultCard: {
    padding: 40,
    borderRadius: 25,
    alignItems: 'center',
    width: '100%',
  },
  defaultIcon: {
    opacity: 0.6,
    marginBottom: 24,
  },
  defaultTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#2c3e50',
    marginBottom: 12,
    textAlign: 'center',
  },
  defaultText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 22,
  },
});
