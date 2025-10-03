import React, {useCallback, useState, useEffect, useRef} from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ToastAndroid,
  ActivityIndicator,
  Modal,
  FlatList,
  Platform,
  Alert,
  Animated,
  Easing,
} from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import WebView from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {BASE_URL} from '../../actions/APIs';
import {
  fetchSpecificCompetition,
  prizeBreakdown,
} from '../../actions/ApiActions';
import {useFocusEffect} from '@react-navigation/native';
import Clipboard from '@react-native-clipboard/clipboard';
import RNFS from 'react-native-fs';

const ViewComp = ({route, navigation}) => {
  const {compId, compType} = route.params;
  const [competition, setCompetition] = useState(null);
  const [prize_b, setPrize_b] = useState(null);
  const [loading, setLoading] = useState(true);
  const [dynamicHeight, setDynamicHeight] = useState(500);
  const [countdown, setCountdown] = useState(null);
  const [modalVisible, setModalVisible] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  
  // Initialize animations
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        easing: Easing.out(Easing.back(1.2)),
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 50,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  useFocusEffect(
    useCallback(() => {
      fetchCompetitionDetails();
    }, [compId, compType]),
  );

  useEffect(() => {
    if (competition && competition.reg_close_date) {
      const endTime = new Date(competition.reg_close_date).getTime();
      const timer = setInterval(() => {
        const now = new Date().getTime();
        const distance = endTime - now;

        if (distance < 0) {
          clearInterval(timer);
          setCountdown(null);
        } else {
          const days = Math.floor(distance / (1000 * 60 * 60 * 24));
          const hours = Math.floor(
            (distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60),
          );
          const minutes = Math.floor(
            (distance % (1000 * 60 * 60)) / (1000 * 60),
          );
          const seconds = Math.floor((distance % (1000 * 60)) / 1000);

          setCountdown(`${days}d ${hours}h ${minutes}m ${seconds}s`);
        }
      }, 1000);

      return () => clearInterval(timer);
    }
  }, [competition]);

  const fetchCompetitionDetails = async () => {
    setLoading(true);
    try {
      const user = await AsyncStorage.getItem('user');
      const userObj = JSON.parse(user);
      const response = await fetchSpecificCompetition(
        compId,
        compType,
        userObj.access_token,
      );

      if (response && response.data) {
        setCompetition(response.data);
        await fetchPrizeBreakdown(
          compId,
          compType,
          userObj.access_token,
        );
      }
    } catch (error) {
      console.error('Failed to fetch competition details:', error);
      Alert.alert('Error', 'Failed to load competition details');
    } finally {
      setLoading(false);
    }
  };

  const fetchPrizeBreakdown = async (compId, compType, accessToken) => {
    try {
      const response = await prizeBreakdown(compId, compType, accessToken);
      if (response && response.data) {
        setPrize_b(response.data);
      }
    } catch (error) {
      console.error('Failed to fetch prize breakdown:', error);
    }
  };

  const videoUpload = async () => {
    try {
      const user = await AsyncStorage.getItem('user');
      const userObj = JSON.parse(user);

      if (!competition.is_purchased && competition.price > 0) {
        navigation.navigate('Payment', {
          compId: compId,
          price: competition.price,
          userId: userObj.id,
          accessToken: userObj.access_token,
          compType: compType,
        });
      } else {
        navigation.navigate('VideoCaptureUpload', {
          compId,
          compType,
          screen: 'View',
        });
      }
    } catch (error) {
      console.error('Video upload error:', error);
    }
  };

  const navigateVideoPreview = () => {
    navigation.navigate('VideoPreview', {compId, compType});
  };

  const copyID = useCallback((id) => {
    Clipboard.setString(id);
    if (Platform.OS === 'android') {
      ToastAndroid.show('Copied to clipboard', ToastAndroid.SHORT);
    } else {
      Alert.alert('Success', 'Copied to clipboard');
    }
  }, []);

  const openModal = () => setModalVisible(true);
  const closeModal = () => setModalVisible(false);

  const handleMediaDownload = async (url, filename) => {
    try {
      const downloadDest = `${RNFS.DownloadDirectoryPath}/${filename}`;
      const result = await RNFS.downloadFile({
        fromUrl: url,
        toFile: downloadDest,
      }).promise;

      if (result.statusCode === 200) {
        Alert.alert('Success', 'File downloaded successfully');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to download file');
    }
  };

  if (loading) {
    return (
      <LinearGradient colors={['#B94EA0', '#8E44AD']} style={styles.gradientContainer}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#fff" />
          <Text style={styles.loadingText}>Loading competition details...</Text>
        </View>
      </LinearGradient>
    );
  }

  if (!competition) {
    return (
      <LinearGradient colors={['#B94EA0', '#8E44AD']} style={styles.gradientContainer}>
        <View style={styles.errorContainer}>
          <Icon name="alert-circle-outline" size={60} color="#fff" />
          <Text style={styles.errorText}>Competition not found</Text>
          <TouchableOpacity style={styles.retryButton} onPress={fetchCompetitionDetails}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </TouchableOpacity>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#B94EA0', '#8E44AD']} style={styles.gradientContainer}>
      <Animated.View
        style={[
          styles.container,
          {
            opacity: fadeAnim,
            transform: [
              {translateY: slideAnim},
              {scale: scaleAnim}
            ]
          }
        ]}
      >
        <ScrollView 
          contentContainerStyle={styles.scrollContainer}
          showsVerticalScrollIndicator={false}
        >
          {/* Header Section */}
          <View style={styles.headerSection}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={() => navigation.goBack()}
            >
              <Icon name="arrow-back" size={24} color="#fff" />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>Competition Details</Text>
          </View>

          {/* Banner Section */}
          <Animated.View style={[styles.bannerContainer, {transform: [{scale: scaleAnim}]}]}>
            <Image
              source={{uri: BASE_URL + competition?.image}}
              style={styles.bannerImage}
              resizeMode="cover"
            />
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={styles.bannerOverlay}
            />
          </Animated.View>

          {/* Tags Section */}
          <View style={styles.tagsContainer}>
            {competition?.stage && (
              <TouchableOpacity style={[styles.tag, {backgroundColor: 'rgba(84, 197, 96, 0.9)'}]}>
                <Text style={styles.tagText}>{competition.stage}</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[styles.tag, {backgroundColor: 'rgba(255, 193, 7, 0.9)'}]}
              onPress={openModal}
            >
              <Text style={styles.tagText}>Prize: ₹{competition?.winning_price}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={[styles.tag, {backgroundColor: 'rgba(255, 87, 34, 0.9)'}]}>
              <Text style={styles.tagText}>
                {competition?.remaining_slots}/{competition?.max_participants}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Main Content */}
          <Animated.View 
            style={[
              styles.contentContainer,
              {transform: [{translateY: slideAnim}]}
            ]}
          >
            <Text style={styles.competitionTitle}>{competition?.name}</Text>
            
            <View style={styles.idContainer}>
              <Text style={styles.competitionId}>{competition?.unique_id}</Text>
              <TouchableOpacity onPress={() => copyID(competition?.unique_id)}>
                <Icon name="copy" size={20} color="#B94EA0" />
              </TouchableOpacity>
            </View>

            <Text style={styles.description}>{competition?.description}</Text>

            {countdown && (
              <View style={styles.countdownContainer}>
                <Text style={styles.countdownLabel}>Registration closes in</Text>
                <View style={styles.countdownBox}>
                  <Text style={styles.countdownText}>{countdown}</Text>
                </View>
              </View>
            )}

            {/* Competition Details Card */}
            <View style={styles.detailsCard}>
              <View style={styles.detailsHeader}>
                <View style={styles.trophyIcon}>
                  <Icon name="trophy-outline" size={35} color="#fff" />
                </View>
                <Text style={styles.detailsTitle}>Competition Details</Text>
              </View>

              <View style={styles.detailsContent}>
                <DetailRow label="Registration Fees" value={`₹${competition?.price}`} />
                <DetailRow label="Start Date" value={competition?.start_date_formatted} />
                <DetailRow label="End Date" value={competition?.end_date_formatted} />
                <DetailRow 
                  label="Registration Opens" 
                  value={
                    competition?.competition_type === 'competition'
                      ? competition?.reg_open_date
                      : competition?.competition?.reg_open_date
                  } 
                />
                <DetailRow 
                  label="Registration Closes" 
                  value={
                    competition?.competition_type === 'competition'
                      ? competition?.reg_close_date
                      : competition?.competition?.reg_close_date
                  } 
                />
                <DetailRow 
                  label="Location" 
                  value={
                    competition?.competition_type === 'competition'
                      ? competition?.location
                      : competition?.competition?.location
                  } 
                />
                <DetailRow label="Category" value={competition?.category} />
                <DetailRow label="Total Slots" value={competition?.max_participants} />
                <DetailRow label="Remaining Slots" value={competition?.remaining_slots} />
              </View>
            </View>

            {/* Rules Section */}
            <View style={styles.rulesCard}>
              <Text style={styles.rulesTitle}>Rules & Guidelines</Text>
              {Array.isArray(competition?.rules) && competition.rules.length > 0 ? (
                competition.rules.map((rule, index) => (
                  <View key={index} style={styles.ruleItem}>
                    <Text style={styles.ruleBullet}>•</Text>
                    <Text style={styles.ruleText}>{rule}</Text>
                  </View>
                ))
              ) : (
                <Text style={styles.noRulesText}>No rules available</Text>
              )}
            </View>

            {/* Media Files Section */}
            {Array.isArray(competition?.media_files) && competition.media_files.length > 0 && (
              <View style={styles.mediaCard}>
                <Text style={styles.mediaTitle}>Media Files</Text>
                {competition.media_files.map((file, index) => (
                  <View key={index} style={styles.mediaItem}>
                    <Text style={styles.mediaFileName}>{index + 1}. {file.title}</Text>
                    <TouchableOpacity
                      style={styles.downloadButton}
                      onPress={() => handleMediaDownload(BASE_URL + file.url, file.title)}
                    >
                      <Icon name="download-outline" size={16} color="#fff" />
                      <Text style={styles.downloadButtonText}>Download</Text>
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}

            {/* Action Button */}
            {competition?.reg_open && (
              <TouchableOpacity
                style={styles.actionButton}
                onPress={() =>
                  competition?.is_done
                    ? navigation.navigate('Leaderboard', {
                        compId:
                          competition?.competition_type === 'competition'
                            ? competition?.id
                            : competition?.competition?.id,
                      })
                    : competition?.is_participated
                    ? navigateVideoPreview()
                    : videoUpload()
                }
              >
                <LinearGradient
                  colors={['#FF6B6B', '#FF8E8E']}
                  style={styles.actionButtonGradient}
                >
                  <Text style={styles.actionButtonText}>
                    {competition?.is_done
                      ? 'View Leaderboard'
                      : competition?.is_participated
                      ? 'Complete Submission'
                      : 'Enroll Now'}
                  </Text>
                  <Icon name="arrow-forward" size={20} color="#fff" />
                </LinearGradient>
              </TouchableOpacity>
            )}
          </Animated.View>
        </ScrollView>
      </Animated.View>

      {/* Prize Modal */}
      <Modal
        transparent={true}
        animationType="slide"
        visible={modalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContainer}>
            <TouchableOpacity style={styles.modalCloseButton} onPress={closeModal}>
              <Icon name="close" size={24} color="#666" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Prize Breakdown</Text>
            {prize_b ? (
              <WebView
                source={{html: prize_b}}
                style={{height: dynamicHeight}}
                onMessage={event => {
                  setDynamicHeight(parseInt(event.nativeEvent.data));
                }}
                injectedJavaScript={`
                  const resizeObserver = new ResizeObserver(entries => {
                    window.ReactNativeWebView.postMessage(document.body.scrollHeight);
                  });
                  resizeObserver.observe(document.body);
                  window.ReactNativeWebView.postMessage(document.body.scrollHeight);
                  true;
                `}
              />
            ) : (
              <ActivityIndicator size="large" color="#B94EA0" />
            )}
          </View>
        </View>
      </Modal>

      {/* Loading Modal */}
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#B94EA0" />
        </View>
      </Modal>
    </LinearGradient>
  );
};

// Helper component for detail rows
const DetailRow = ({label, value}) => (
  <View style={styles.detailRow}>
    <Text style={styles.detailLabel}>{label}:</Text>
    <Text style={styles.detailValue}>{value}</Text>
  </View>
);

const styles = StyleSheet.create({
  gradientContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  scrollContainer: {
    paddingBottom: 30,
  },
  headerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 50,
    paddingBottom: 20,
  },
  backButton: {
    padding: 8,
    borderRadius: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    marginRight: 15,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#fff',
  },
  bannerContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 5},
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  bannerImage: {
    width: '100%',
    height: 220,
  },
  bannerOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 100,
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    marginBottom: 20,
    gap: 10,
  },
  tag: {
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  tagText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  contentContainer: {
    backgroundColor: '#fff',
    marginHorizontal: 20,
    borderRadius: 20,
    padding: 20,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  competitionTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  idContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    gap: 10,
  },
  competitionId: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#666',
  },
  description: {
    fontSize: 16,
    color: '#555',
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  countdownContainer: {
    backgroundColor: '#FFF3CD',
    borderRadius: 12,
    padding: 15,
    marginBottom: 20,
    alignItems: 'center',
  },
  countdownLabel: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 8,
  },
  countdownBox: {
    backgroundColor: '#FFC107',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 25,
  },
  countdownText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#fff',
  },
  detailsCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  detailsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  trophyIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#B94EA0',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    elevation: 5,
    shadowColor: '#B94EA0',
    shadowOffset: {width: 0, height: 3},
    shadowOpacity: 0.3,
    shadowRadius: 5,
  },
  detailsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  detailsContent: {
    gap: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    color: '#333',
    fontWeight: 'bold',
    flex: 1,
    textAlign: 'right',
  },
  rulesCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  rulesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  ruleItem: {
    flexDirection: 'row',
    marginBottom: 10,
    alignItems: 'flex-start',
  },
  ruleBullet: {
    fontSize: 18,
    color: '#B94EA0',
    fontWeight: 'bold',
    marginRight: 10,
    marginTop: 2,
  },
  ruleText: {
    flex: 1,
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  noRulesText: {
    fontSize: 14,
    color: '#999',
    fontStyle: 'italic',
    textAlign: 'center',
  },
  mediaCard: {
    backgroundColor: '#F8F9FA',
    borderRadius: 15,
    padding: 20,
    marginBottom: 20,
  },
  mediaTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  mediaItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  mediaFileName: {
    flex: 1,
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#B94EA0',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    gap: 5,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  actionButton: {
    borderRadius: 25,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#FF6B6B',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  actionButtonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    paddingHorizontal: 30,
    gap: 10,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    margin: 20,
    maxHeight: '80%',
    minWidth: '90%',
  },
  modalCloseButton: {
    alignSelf: 'flex-end',
    padding: 5,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    textAlign: 'center',
    marginBottom: 20,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  loadingText: {
    color: '#fff',
    fontSize: 16,
    marginTop: 10,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 40,
  },
  errorText: {
    color: '#fff',
    fontSize: 18,
    textAlign: 'center',
    marginVertical: 20,
  },
  retryButton: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 30,
    paddingVertical: 12,
    borderRadius: 25,
  },
  retryButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ViewComp;