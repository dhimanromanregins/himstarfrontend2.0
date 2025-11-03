import React, {useCallback, useState, useEffect, useLayoutEffect, useMemo} from 'react';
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
  StatusBar,
} from 'react-native';
import WebView from 'react-native-webview';
import Icon from 'react-native-vector-icons/Ionicons';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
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

  // Helper function to construct proper banner image URL - Memoized to prevent re-renders
  const bannerImageUrl = useMemo(() => {
    if (!competition) return '';
    
    let imageUrl = '';
    let comp = competition;
    
    // Handle tournament type competitions
    if (competition?.competition_type === 'tournament') {
      comp = competition?.competition;
    }
    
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
    
    // Only log once when competition data changes
    if (imageUrl && comp?.name) {
      console.log('Banner image URL constructed:', imageUrl, 'for competition:', comp?.name);
    }
    
    return imageUrl;
  }, [competition]);

  const fetchCompetition = async () => {
    console.log('🚀 Fetching Competition Details...');
    console.log('   - Competition ID:', compId);
    console.log('   - Competition Type:', compType);
    
    const result = await fetchSpecificCompetition(navigation, compId, compType);
    
    console.log('📊 Competition API Response Status:', result[0]);
    
    if (result[0] === 200) {
      console.log('✅ Competition API Response SUCCESS');
      console.log('📋 FULL COMPETITION API RESPONSE:');
      console.log('=====================================');
      console.log(JSON.stringify(result[1], null, 2));
      console.log('=====================================');
      
      console.log('🎯 Competition Details Breakdown:');
      const comp = result[1];
      console.log('   - ID:', comp?.id);
      console.log('   - Name:', comp?.name);
      console.log('   - Competition Type:', comp?.competition_type);
      console.log('   - Description:', comp?.description);
      console.log('   - Start Date:', comp?.start_date);
      console.log('   - End Date:', comp?.end_date);
      console.log('   - Registration Open Date:', comp?.registration_open_date);
      console.log('   - Registration Close Date:', comp?.registration_close_date);
      console.log('   - Is Participated:', comp?.is_participated);
      console.log('   - Is Done:', comp?.is_done);
      console.log('   - User Has Paid:', comp?.user_has_paid);
      console.log('   - Can Participate:', comp?.can_participate);
      console.log('   - Reg Open:', comp?.reg_open);
      console.log('   - Max Participants:', comp?.max_participants);
      console.log('   - Remaining Slots:', comp?.remaining_slots);
      console.log('   - Banner Image:', comp?.banner_image);
      console.log('   - Entry Fee:', comp?.entry_fee);
      console.log('   - Prize Pool:', comp?.prize_pool);
      console.log('   - Status:', comp?.status);
      
      if (comp?.competition_type === 'tournament' && comp?.competition) {
        console.log('🎪 Nested Competition Object (Tournament):');
        console.log('     - Nested ID:', comp.competition?.id);
        console.log('     - Nested Name:', comp.competition?.name);
        console.log('     - Nested Start Date:', comp.competition?.start_date);
        console.log('     - Nested End Date:', comp.competition?.end_date);
        console.log('     - Nested Registration Open:', comp.competition?.registration_open_date);
        console.log('     - Nested Registration Close:', comp.competition?.registration_close_date);
        console.log('     - Nested User Has Paid:', comp.competition?.user_has_paid);
        console.log('     - Nested Is Participated:', comp.competition?.is_participated);
        console.log('     - Nested Can Participate:', comp.competition?.can_participate);
      }
      
      setCompetition(result[1]);
    } else {
      console.log('❌ Competition API Response FAILED');
      console.log('   - Status Code:', result[0]);
      console.log('   - Error Response:', result[1]);
      ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
      navigation.goBack();
    }
    setLoading(false);
  };

  const prizeBreakDown = async () => {
    const result = await prizeBreakdown(navigation, {
      type: compType,
      id: compId,
    });
    if (result[0] === 200) {
      console.log(result[1]);
      setPrize_b(result[1]);
    } else {
      ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
      navigation.goBack();
    }
    setLoading(false);
  };

  //   console.log(prize_b, '=========================')

  useFocusEffect(
    useCallback(() => {
      if (!compId) {
        ToastAndroid.show(
          'Unable to view this competition, please try after some time.',
          ToastAndroid.SHORT,
        );
        navigation.goBack();
      } else {
        fetchCompetition();
        prizeBreakDown();
      }
      return () => {};
    }, []),
  );

  useEffect(() => {
    if (competition?.reg_open && competition?.registration_close_date) {
      const interval = setInterval(() => {
        const now = new Date().getTime();

        const closeDateString = competition?.registration_close_date.replace(
          ' at ',
          'T',
        );
        const closeDate = new Date(closeDateString);
        const targetDate = closeDate.getTime();
        // Check for invalid date
        if (isNaN(closeDate.getTime())) {
          console.error(
            'Invalid date format:',
            competition.registration_close_date,
          );
          clearInterval(interval);
          return;
        }

        // Calculate the remaining time
        const distance = targetDate - now;

        if (distance < 0) {
          clearInterval(interval);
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

      return () => clearInterval(interval); // Cleanup interval on unmount
    }
  }, [competition]);

  // Debug useEffect to log date comparisons
  useEffect(() => {
    if (competition) {
      const currentDate = new Date();
      console.log('=== Date Comparison Debug ===');
      console.log('Current Date/Time:', currentDate.toISOString());
      console.log('Competition Start Date:', competition.start_date);
      console.log('Competition End Date:', competition.end_date);
      
      const regOpenDate = competition?.competition_type === 'competition' 
        ? competition?.registration_open_date 
        : competition?.competition?.registration_open_date;
      const regCloseDate = competition?.competition_type === 'competition'
        ? competition?.registration_close_date
        : competition?.competition?.registration_close_date;
        
      console.log('Registration Open Date:', regOpenDate);
      console.log('Registration Close Date:', regCloseDate);
      console.log('Registration Open Flag:', competition?.reg_open);
      console.log('Has Competition Started:', hasCompetitionStarted());
      console.log('Is Registration Open:', isRegistrationOpen());
      console.log('Should Show Leaderboard:', shouldShowLeaderboard());
      console.log('Should Show Enroll Button:', shouldShowEnrollButton());
      
      // Additional debugging for tournament logic
      console.log('🎯 Competition Type:', competition?.competition_type);
      console.log('🎯 Is Participated:', competition?.is_participated);
      console.log('🎯 User Has Paid:', competition?.user_has_paid);
      console.log('🎯 Competition User Has Paid:', competition?.competition?.user_has_paid);
      console.log('🎯 Current Date:', new Date().toISOString());
      console.log('🎯 Start Date:', competition?.start_date);
    }
  }, [competition]);

  const viewCompReels = () => {
    if (competition.competition_type === 'tournament') {
      navigation.navigate('Reels', {value: 'TOUR-' + competition.id});
    } else {
      navigation.navigate('Reels', {value: 'COMP-' + competition.id});
    }
  };

  // useEffect(() => {
  //     if (!compId) {
  //         ToastAndroid.show('Unable to view this competition, please try after some time.', ToastAndroid.SHORT);
  //         navigation.goBack();
  //         return;
  //     }
  //     fetchCompetition();
  // }, []);

  // const compRegister = async () => {
  //     const email = await AsyncStorage.getItem('AuthEmail');
  //     const name = await AsyncStorage.getItem('AuthName');
  //     const phone = await AsyncStorage.getItem('AuthPhone');
  //     const reg_id = await AsyncStorage.getItem('RegAuthId');
  //     console.log(email, name, phone, reg_id);
  //     if (!email || !name || !phone || !reg_id) {
  //         ToastAndroid.show('Please update your profile before competetion register.', ToastAndroid.SHORT);
  //         return;
  //     }
  //     navigation.navigate('Payment', { compId: competition?.id, compType: competition?.competition_type, amount: String(competition?.price), productInfo: competition?.name, firstName: name, email: email, phone: phone, reg_id: String(reg_id) });
  // };

  const prizeList = competition?.prizes || [
    {id: 1, position: '1st', amount: 10000},
    {id: 2, position: '2nd', amount: 5000},
    {id: 3, position: '3rd', amount: 2000},
  ];

  const openModal = () => {
    setModalVisible(true);
  };

  const closeModal = () => {
    setModalVisible(false);
  };

  const isVideoButtonDisabled = () => {
    const currentDate = new Date();
    const startDate = new Date(competition?.start_date);
    const endDate = new Date(competition?.end_date);

    // Disable button if current date is before the start date or after the end date
    return currentDate < startDate || currentDate > endDate;
  };

  const videoUpload = () => {
    navigation.navigate('VideoCreate', {competition: competition});
  };

  const navigateVideoPreview = async () => {
    // Check if temp_video is valid, otherwise provide a fallback
    const tempVideoUri = (competition?.temp_video && 
                         competition.temp_video !== 'null' && 
                         competition.temp_video.trim() !== '') 
      ? BASE_URL + competition.temp_video 
      : null; // Let VideoPreview handle the fallback
      
    console.log('🔄 Navigating to VideoPreview with temp_video URI:', tempVideoUri);
    
    navigation.navigate('VideoPreview', {
      uri: tempVideoUri,
      videoDimensions: null,
      competition: competition,
    });
  };

  const copyID = id => {
    Clipboard.setString(id);
    ToastAndroid.show('Copied!', ToastAndroid.SHORT);
  };

  const enrollComp = () => {
    console.log('competition?.can_participate>>>', competition?.can_participate)
    if (competition?.can_participate === true){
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
    else if (competition?.can_participate === false){
      ToastAndroid.show('You are not eligible to participate in this competition', ToastAndroid.SHORT);
    }
    else{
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
  };

  const toLeaderBoard = () => {
    const startDateStr = competition.start_date;

    const startDate = new Date(startDateStr.replace(' ', 'T')); 

    const currentTime = new Date(); 
    const compId =
      competition?.competition_type === 'competition'
        ? competition?.id
        : competition?.competition?.id;

    if (
      compId &&
      competition.max_participants != competition.remaining_slots &&
      currentTime >= startDate
    ) {
      navigation.navigate('Leaderboard', {compId});
    } else {
      console.error('compId is undefined. Ensure competition data is correct.');
      Alert.alert('Message', 'There is no participant in the contest yet');
    }
  };

  // Helper function to check if competition has started
  const hasCompetitionStarted = () => {
    if (!competition?.start_date) return false;
    
    const currentDate = new Date();
    const startDate = new Date(competition.start_date.replace(' ', 'T'));
    
    return currentDate >= startDate;
  };

  // Helper function to check if registration is open
  const isRegistrationOpen = () => {
    if (!competition) return false;
    
    const currentDate = new Date();
    
    // Get registration dates based on competition type
    const regOpenDate = competition?.competition_type === 'competition' 
      ? competition?.registration_open_date 
      : competition?.competition?.registration_open_date;
      
    const regCloseDate = competition?.competition_type === 'competition'
      ? competition?.registration_close_date
      : competition?.competition?.registration_close_date;
    
    if (!regOpenDate || !regCloseDate) {
      // Fallback to reg_open flag if dates are not available
      return competition?.reg_open;
    }
    
    const registrationStart = new Date(regOpenDate.replace(' at ', 'T').replace(' ', 'T'));
    const registrationEnd = new Date(regCloseDate.replace(' at ', 'T').replace(' ', 'T'));
    
    return currentDate >= registrationStart && currentDate <= registrationEnd;
  };

  // Helper function to check if leaderboard should be visible
  const shouldShowLeaderboard = () => {
    if (!competition) return false;
    
    // For tournaments, show leaderboard if user has participated or paid
    if (competition.competition_type === 'tournament') {
      const userHasPaid = competition?.competition?.user_has_paid || competition?.user_has_paid;
      const userHasParticipated = competition.is_participated;
      
      console.log('🎯 Tournament Leaderboard Check:');
      console.log('   - User Has Paid:', userHasPaid);
      console.log('   - User Has Participated:', userHasParticipated);
      console.log('   - Competition Started:', hasCompetitionStarted());
      
      // Show leaderboard if user has paid/enrolled OR has participated OR tournament has started
      const shouldShow = userHasPaid || userHasParticipated || hasCompetitionStarted();
      console.log('   - Should Show Leaderboard:', shouldShow);
      return shouldShow;
    }
    
    // For regular competitions, show leaderboard if competition has started
    return hasCompetitionStarted();
  };

  // Helper function to check if enroll button should be visible
  const shouldShowEnrollButton = () => {
    if (!competition) return false;
    
    // Show enroll button if registration is open
    return isRegistrationOpen();
  };

  const handleMediaDownload = async (url, fileName) => {
    try {
      const downloadDest =
        Platform.OS === 'android'
          ? `${RNFS.DownloadDirectoryPath}/${fileName}`
          : `${RNFS.DocumentDirectoryPath}/${fileName}`;

      const ret = RNFS.downloadFile({
        fromUrl: url,
        toFile: downloadDest,
      });

      const result = await ret.promise;

      if (result.statusCode === 200) {
        ToastAndroid.show(
          'Download Successful, ' + `File saved to: ${downloadDest}`,
          ToastAndroid.SHORT,
        );
      } else {
        ToastAndroid.show('Download Failed!', ToastAndroid.SHORT);
      }
    } catch (error) {
      console.error('Download error:', error);
      ToastAndroid.show('Download Failed!', ToastAndroid.SHORT);
    }
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#B94EA0" translucent={false} />
      
      {/* Enhanced Header with Gradient - Similar to EditProfile */}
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
              <MaterialIcons name="arrow-back" size={24} color="#B94EA0" />
            </View>
          </TouchableOpacity>
          <Text style={styles.title}>Competition Details</Text>
          <View style={styles.headerSpacer} />
        </View>
      </LinearGradient>

      <ScrollView contentContainerStyle={styles.container}>
        <Image
          source={{
            uri: bannerImageUrl,
          }}
          style={styles.bannerImage}
          onError={(error) => {
            console.log('Banner image failed to load:', bannerImageUrl, error.nativeEvent.error);
          }}
          onLoad={() => {
            console.log('Banner image loaded successfully:', bannerImageUrl);
          }}
        />

      <View style={styles.videoButtonContainer}>
        <TouchableOpacity
          onPress={viewCompReels}
          disabled={isVideoButtonDisabled()}
          style={[
            styles.videoButton,
            {backgroundColor: isVideoButtonDisabled() ? '#C4C4C4' : '#B94EA0'},
          ]}>
          <Icon name="play" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      <Modal
        animationType="fade"
        transparent={true}
        visible={modalVisible}
        onRequestClose={closeModal}>
        <View style={styles.modalBackground}>
          <View style={styles.modalContainer}>
            {/* Modern Close Button */}
            <TouchableOpacity
              style={styles.modernCloseButton}
              onPress={() => closeModal()}
              activeOpacity={0.8}>
              <LinearGradient
                colors={['#ff6b6b', '#ee5a52']}
                style={styles.closeButtonGradient}>
                <Icon name="close" size={22} color="#fff" />
              </LinearGradient>
            </TouchableOpacity>
            
            {/* Header with Gradient */}
            <LinearGradient
              colors={['#B94EA0', '#764ba2']}
              style={styles.modalHeader}>
              <Icon name="trophy-outline" size={28} color="#fff" />
              <Text style={styles.modernModalTitle}>Prize Breakdown</Text>
            </LinearGradient>
            
            {/* Header Row */}
            <View style={styles.modernHeaderContainer}>
              <LinearGradient
                colors={['#f093fb', '#f5576c']}
                style={styles.headerGradient}>
                <Text style={styles.modernHeaderText}>Position</Text>
                <Text style={styles.modernHeaderText}>Prize Amount</Text>
              </LinearGradient>
            </View>
            
            {/* Prize List */}
            <ScrollView
              contentContainerStyle={styles.modernScrollContent}
              showsVerticalScrollIndicator={false}>
              <FlatList
                data={prize_b}
                keyExtractor={item => item.id.toString()}
                renderItem={({item, index}) => (
                  <View style={[styles.modernPrizeItem, {
                    backgroundColor: index % 2 === 0 ? '#f8f9fa' : '#ffffff'
                  }]}>
                    <View style={styles.positionContainer}>
                      <LinearGradient
                        colors={
                          index === 0 ? ['#FFD700', '#FFA500'] : // Gold for 1st
                          index === 1 ? ['#C0C0C0', '#A9A9A9'] : // Silver for 2nd  
                          index === 2 ? ['#CD7F32', '#B8860B'] : // Bronze for 3rd
                          ['#667eea', '#764ba2'] // Default gradient for others
                        }
                        style={styles.positionBadge}>
                        <Text style={styles.modernPosition}>{item.position}</Text>
                      </LinearGradient>
                    </View>
                    <View style={styles.amountContainer}>
                      <Text style={styles.modernAmount}>₹{item.prize}</Text>
                      <Text style={styles.amountSubtext}>Prize Money</Text>
                    </View>
                  </View>
                )}
                scrollEnabled={false}
              />
            </ScrollView>
          </View>
        </View>
      </Modal>

      <View style={styles.compTagsContainer}>
        {competition?.competition_type === 'competition' && (
          <TouchableOpacity
            style={[styles.tag, {backgroundColor: 'rgba(84, 197, 96, 0.49)'}]}>
            <Text style={styles.tagText}>{competition?.stage}</Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={[styles.tag, {backgroundColor: 'rgba(226, 170, 25, 0.49)'}]}
          onPress={openModal}>
          <Text style={styles.tagText}>
            Prize : ₹{competition?.winning_price}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tag, {backgroundColor: 'rgba(135, 73, 54, 0.49)'}]}>
          <Text style={styles.tagText}>
            {competition?.remaining_slots}/{competition?.max_participants}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.detailsContainer}>
        <Text style={styles.competitionName}>{competition?.name}</Text>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 5,
          }}>
          <Text style={{textAlign: 'center', fontSize: 12, fontWeight: 'bold'}}>
            {competition?.unique_id}
          </Text>
          <TouchableOpacity onPress={() => copyID(competition?.unique_id)}>
            <Icon name="copy" size={20} color="black" />
          </TouchableOpacity>
        </View>

        <Text style={styles.description}>{competition?.description}</Text>

        {countdown && (
          <View style={styles.registration1}>
            <Text style={styles.registration1text}>Registration closes in</Text>
            <View style={styles.boxcontainer}>
              <Text style={styles.box}>{countdown}</Text>
            </View>
          </View>
        )}

        <View style={styles.bordercircle}>
          <View style={styles.circle}>
            <Icon
              name="trophy-outline"
              size={35}
              color="#fff"
              style={styles.iconclass}
            />
          </View>

          <View style={styles.detailsborder}>
            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Registration Fees: </Text>
              <Text style={styles.textValue}>₹{competition?.price}</Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Start Date: </Text>
              <Text style={styles.textValue}>
                {competition?.competition_type === 'competition'
                  ? competition?.start_date
                  : competition?.competition?.start_date}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>End Date: </Text>
              <Text style={styles.textValue}>
                {competition?.competition_type === 'competition'
                  ? competition?.end_date
                  : competition?.competition?.end_date}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Registration Opens: </Text>
              <Text style={styles.textValue}>
                {competition?.competition_type === 'competition'
                  ? competition?.registration_open_date
                  : competition?.competition?.registration_open_date}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Registration Closes: </Text>
              <Text style={styles.textValue}>
                {competition?.competition_type === 'competition'
                  ? competition?.registration_close_date
                  : competition?.competition?.registration_close_date}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Location: </Text>
              <Text style={styles.textValue}>
                {competition?.competition_type === 'competition'
                  ? competition?.location
                  : competition?.competition?.location}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Category: </Text>
              <Text style={styles.textValue}>{competition?.category}</Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Total Slots: </Text>
              <Text style={styles.textValue}>
                {competition?.max_participants}
              </Text>
            </View>

            <View style={styles.textContainer}>
              <Text style={styles.textLabel}>Remaining Slots: </Text>
              <Text style={styles.textValue}>
                {competition?.remaining_slots}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rulesContainer}>
          <Text style={styles.rulesHeading}>Rules:</Text>
          <View>
            {Array.isArray(competition?.rules) &&
            competition.rules.length > 0 ? (
              competition.rules.map((rule, index) => (
                <Text style={styles.rulesText} key={index}>
                  <Text
                    style={{
                      fontWeight: 'bold',
                      fontSize: 18,
                      color: '#B94EA0',
                    }}>
                    •{' '}
                  </Text>
                  {rule}
                </Text>
              ))
            ) : (
              <Text style={styles.rulesText}>No rules available</Text>
            )}
          </View>
        </View>

        {Array.isArray(competition?.media_files) &&
          competition.media_files.length > 0 && (
            <View>
              <Text style={styles.rulesHeading}>Media Files:</Text>
              {competition.media_files.map((file, index) => (
                <View style={{marginVertical: 5}} key={index}>
                  <Text
                    style={{fontWeight: 'bold', fontSize: 15, color: '#000'}}>
                    {index + 1}. {file.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() =>
                      handleMediaDownload(BASE_URL + file.url, file.title)
                    }
                    style={{
                      backgroundColor: '#B94EA0',
                      width: 60,
                      borderRadius: 5,
                      padding: 3,
                      marginHorizontal: 10,
                      display: 'flex',
                      justifyContent: 'center',
                      alignItems: 'center',
                    }}>
                    <Text style={{color: 'white'}}>Download</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          )}
        <View style={styles.buttonContainer}>
          {/* Show buttons based on different date conditions */}
          {shouldShowLeaderboard() && shouldShowEnrollButton() ? (
            // Show both Leaderboard and Enroll buttons when both conditions are met
            // (Competition is active AND registration period is active)
            <>
              <TouchableOpacity
                style={[styles.actionButton, styles.leaderboardButton]}
                onPress={toLeaderBoard}>
                <LinearGradient
                  colors={['#f59e0b', '#d97706']}
                  style={styles.buttonGradient}>
                  <Icon name="trophy" size={20} color="#fff" />
                  <Text style={styles.buttonText}>Leaderboard</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={[styles.actionButton, styles.enrollButton]}
                onPress={() => {
                  // Check participation eligibility first
                  if (competition?.can_participate === false) {
                    ToastAndroid.show('You are not eligible to participate in this competition', ToastAndroid.SHORT);
                    return;
                  }
                  
                  const userHasPaid = competition?.competition_type === 'tournament' 
                    ? competition?.competition?.user_has_paid || competition?.user_has_paid
                    : competition?.user_has_paid;
                  
                  if (!userHasPaid) {
                    videoUpload();
                  }
                  // If user_has_paid is true, do nothing (no navigation)
                }}>
                <LinearGradient
                  colors={['#B94EA0', '#764ba2']}
                  style={styles.buttonGradient}>
                  <Icon name="person-add" size={20} color="#fff" />
                  <Text style={styles.buttonText}>
                    {(competition?.competition_type === 'tournament' 
                      ? competition?.competition?.user_has_paid || competition?.user_has_paid
                      : competition?.user_has_paid) ? 'Complete' : 'Enroll Now'}
                  </Text>
                </LinearGradient>
              </TouchableOpacity>
            </>
          ) : shouldShowLeaderboard() ? (
            // Show only Leaderboard button 
            // (Competition is active - between start and end dates)
            <TouchableOpacity
              style={[styles.actionButton, styles.enrollButtonSingle]}
              onPress={toLeaderBoard}>
              <LinearGradient
                colors={['#f59e0b', '#d97706']}
                style={styles.buttonGradient}>
                <Icon name="trophy" size={20} color="#fff" />
                <Text style={styles.buttonText}>Leaderboard</Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : shouldShowEnrollButton() ? (
            // Show only Enroll button 
            // (Registration period is active - between reg open and reg close dates)
            <TouchableOpacity
              style={[styles.actionButton, styles.enrollButtonSingle]}
              onPress={() => {
                // Check participation eligibility first
                if (competition?.can_participate === false) {
                  ToastAndroid.show('You are not eligible to participate in this competition', ToastAndroid.SHORT);
                  return;
                }
                
                const userHasPaid = competition?.competition_type === 'tournament' 
                  ? competition?.competition?.user_has_paid || competition?.user_has_paid
                  : competition?.user_has_paid;
                
                if (!userHasPaid) {
                  videoUpload();
                }
                // If user_has_paid is true, do nothing (no navigation)
              }}>
              <LinearGradient
                colors={['#B94EA0', '#764ba2']}
                style={styles.buttonGradient}>
                <Icon name="person-add" size={20} color="#fff" />
                <Text style={styles.buttonText}>
                  {(competition?.competition_type === 'tournament' 
                    ? competition?.competition?.user_has_paid || competition?.user_has_paid
                    : competition?.user_has_paid) ? 'Complete' : 'Enroll Now'}
                </Text>
              </LinearGradient>
            </TouchableOpacity>
          ) : (
            // Show message when neither condition is met
            <View style={styles.noButtonContainer}>
              <Text style={styles.noButtonText}>
                {!hasCompetitionStarted() && !isRegistrationOpen() 
                  ? "Competition not yet started and registration not open" 
                  : !hasCompetitionStarted() 
                  ? "Competition not yet started"
                  : "Registration is currently closed"}
              </Text>
            </View>
          )}
        </View>
      </View>
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <ActivityIndicator size="large" color="#B94EA0" />
        </View>
      </Modal>
    </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  header: {
    // paddingTop: Platform.OS === 'ios' ? 45 : 25,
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
  container: {
    flexGrow: 1,
    backgroundColor: '#fff',
  },
  webview: {
    width: '100%',
  },
  backButtonContainer: {
    position: 'absolute',
    top: 10,
    left: 10,
    zIndex: 10,
  },
  backButton: {
    padding: 10,
  },
  bannerImage: {
    width: '85%',
    height: 200,
    borderRadius: 30,
    margin: 30,
    marginBottom: 5,
  },
  compTagsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    paddingHorizontal: 10,
  },
  tag: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    height: 30,
    marginHorizontal: 3,
    borderRadius: 30,
    width: '50%',
  },
  tagText: {
    color: '#000',
    fontSize: 12,
  },
  detailsContainer: {
    padding: 20,
  },
  competitionName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
    textAlign: 'justify',
  },
  textContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    justifyContent: 'space-between',
  },
  textLabel: {
    fontSize: 14,
    color: '#000',
    // fontWeight: 'bold',
    fontFamily: 'DMSans_400Regular',
  },
  textValue: {
    fontSize: 14,
    color: '#B94EA0',
    fontWeight: '800',
  },
  rulesContainer: {
    marginBottom: 20,
  },
  rulesHeading: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#B94EA0',
    marginBottom: 5,
  },
  rulesText: {
    fontSize: 14,
    color: '#666',
    width: '100%',
    paddingVertical: 3,
  },
  // Modern Button Styles
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
    gap: 12,
    paddingHorizontal: 5,
  },
  actionButton: {
    borderRadius: 15,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    overflow: 'hidden',
  },
  leaderboardButton: {
    flex: 1,
  },
  enrollButton: {
    flex: 1,
  },
  enrollButtonSingle: {
    flex: 1,
  },
  buttonGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    gap: 8,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  registration1text: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    fontSize: 16,
    color: '#000',
    fontWeight: '700',
  },
  registration1: {
    flex: 1,
    alignItems: 'flex-end',
    justifyContent: 'flex-end',
    fontSize: 16,
    color: '#000',
  },

  boxcontainer: {
    flex: 1,
    alignItems: 'flex-end', // Aligns content to the right
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(84, 197, 96, 0.49)',
    padding: 8,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 10,
  },
  box: {
    fontSize: 14,
    fontWeight: '800', // 'semibold' should be replaced with '600' (valid font weight)
  },

  detailsborder: {
    borderBlockColor: '#000',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 20,
  },
  bordercircle: {
    position: 'relative', // Make sure the parent has relative positioning
  },
  circle: {
    backgroundColor: '#B94EA0',
    borderRadius: 100, // Circular shape
    width: 50,
    height: 50,
    position: 'absolute',
    left: '45%',
    top: -25,
    zIndex: 1,
    justifyContent: 'center', // Vertically center the content inside the circle
    alignItems: 'center', // Horizontally center the content inside the circle
  },
  iconclass: {
    fontSize: 30, // Control the icon size
  },

  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
  countdownContainer: {
    padding: 12,
    backgroundColor: '#FAF3E0',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 12,
    borderWidth: 1,
    borderColor: '#E0C097',
  },
  countdownText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#5C3D2E',
    textAlign: 'center',
  },
  videoButtonContainer: {
    position: 'absolute',
    top: 20,
    right: 10,
    zIndex: 10,
  },
  videoButton: {
    backgroundColor: '#B94EA0',
    padding: 10,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    width: 50,
    height: 50,
  },

  modalBackground: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
  },
  modalContainer: {
    width: '92%',
    maxHeight: '85%',
    backgroundColor: '#ffffff',
    borderRadius: 25,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    overflow: 'hidden',
  },
  modernCloseButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 10,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  closeButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 25,
    paddingHorizontal: 20,
    gap: 12,
  },
  modernModalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  modernHeaderContainer: {
    marginHorizontal: 20,
    marginBottom: 20,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  headerGradient: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 15,
    paddingHorizontal: 20,
  },
  modernHeaderText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    flex: 1,
  },
  modernScrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 25,
  },
  modernPrizeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    marginVertical: 4,
    borderRadius: 15,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  positionContainer: {
    flex: 1,
    alignItems: 'flex-start',
  },
  positionBadge: {
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  modernPosition: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
  },
  amountContainer: {
    flex: 1,
    alignItems: 'flex-end',
  },
  modernAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#B94EA0',
    marginBottom: 2,
  },
  amountSubtext: {
    fontSize: 12,
    color: '#666',
    fontStyle: 'italic',
  },
  noButtonContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    backgroundColor: '#f5f5f5',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  noButtonText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    fontWeight: '500',
  },
});

export default ViewComp;
