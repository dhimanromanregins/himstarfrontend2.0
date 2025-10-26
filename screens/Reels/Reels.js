import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, Animated, Dimensions, TouchableOpacity, Image, Modal, TextInput, StyleSheet, Share, ToastAndroid, RefreshControl, StatusBar, SafeAreaView } from 'react-native';
import Video from 'react-native-video';
import { useIsFocused } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { listParticipantsVideos, postLikes, likePost, postComments, postComment } from '../../actions/ApiActions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { BASE_URL } from '../../actions/APIs';
import LikeIcon from './../../assets/images/likes.svg';
import VoteIcon from './../../assets/images/vote.svg';
import VotedIcon from './../../assets/images/voted.svg';


const { height } = Dimensions.get('window');

const Reels = ({ route, navigation }) => {
  const { value, vId } = route.params || {};
  
  // Debug route params immediately
  console.log('🎬 REELS COMPONENT INITIALIZED');
  console.log('📱 Route params:', route.params);
  console.log('🎯 Value:', value);
  console.log('🆔 VId:', vId);
  
  const [videos, setVideos] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [reelsLoading, setReelsLoading] = useState(true);
  const [paused, setPaused] = useState(false);
  const isFocused = useIsFocused();
  const [isMuted, setIsMuted] = useState(false);
  const [commentsModalVisible, setCommentsModalVisible] = useState(false);
  const [likesModalVisible, setLikesModalVisible] = useState(false);
  const [comments, setComments] = useState([]);
  const [likes, setLikes] = useState([]);
  const [likesLoading, setLikesLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [newComment, setNewComment] = useState('');
  const [userId, setUserId] = useState(null);
  const [userPicture, setUserPicture] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [commentAdding, setCommentAdding] = useState(false);

  // Helper function for proper image URL construction
  const getImageUrl = (profile_image) => {
    if (!profile_image) return null;
    
    if (profile_image.includes('media') || profile_image.startsWith('/media')) {
      return BASE_URL + (profile_image.startsWith('/') ? profile_image.slice(1) : profile_image);
    } else if (profile_image.startsWith('http')) {
      return profile_image;
    } else {
      return BASE_URL + 'media/' + profile_image;
    }
  };

  const fetchUser = async()=>{    
    console.log('👤 fetchUser called');
    const id = await AsyncStorage.getItem('RegAuthId');
    const userPic = await AsyncStorage.getItem('AuthImage');
    console.log('👤 Retrieved userId:', id);
    console.log('👤 Retrieved userPic:', userPic ? 'exists' : 'null');
    setUserPicture(userPic);
    setUserId(id);
  };
  
  const getPostedVideos = async() => {
    console.log('🎥 getPostedVideos called with userId:', userId);
    console.log('🎥 value parameter:', value);
    console.log('🎥 vId parameter:', vId);
    console.log('🎥 isLoadingVideos flag:', isLoadingVideos);
    
    if (!userId){
      console.log('❌ No userId, returning early');
      console.log('❌ Current userId state:', userId);
      return;
    }
    
    if (isLoadingVideos) {
      console.log('⏳ Already loading videos, preventing duplicate call');
      return;
    }
    
    if (!value) {
      console.log('⚠️ No value parameter provided');
      console.log('⚠️ This might be the issue - value is required for API call');
      setVideos([]);
      setReelsLoading(false);
      return;
    }
    
    setIsLoadingVideos(true);
    setReelsLoading(true);
    
    try {
      console.log('📡 Making API call to listParticipantsVideos...');
      const apiParams = { value: value };
      console.log('📡 API parameters:', apiParams);
      
      const result = await listParticipantsVideos(navigation, apiParams);
      console.log('📡 Raw API result:', result);
      console.log('📡 API status code:', result[0]);
      console.log('📡 API data:', result[1]);
      
      if (result[0] === 200){
        const videosData = result[1] || [];
        console.log('✅ API success, videos data:', videosData);
        console.log('✅ Videos count:', videosData.length);
        
        if (videosData.length === 0) {
          console.log('📭 API returned empty array - no videos available');
        }
        
        if (vId){
          const specificVideo = videosData.find(video => video.id === vId);
          const otherVideos = videosData.filter(video => video.id !== vId);
          const reorderedVideos = specificVideo ? [specificVideo, ...otherVideos] : videosData;
          setVideos(reorderedVideos);
          console.log('🎯 Reordered videos for specific vId:', vId, 'count:', reorderedVideos.length);
        }
        else{
          setVideos(videosData);
          console.log('📹 Set all videos, count:', videosData.length);
        }
      } else {
        console.log('❌ API failed with status:', result[0]);
        console.log('❌ API error message:', result[1]);
        setVideos([]);
        
        // Show user-friendly error
        if (result[0] === 404) {
          console.log('❌ 404 Error - No videos found or competition not found');
        } else if (result[0] === 401) {
          console.log('❌ 401 Error - Authentication issue');
        } else {
          console.log('❌ Other API error:', result[0]);
        }
      }
    } catch (error) {
      console.log('💥 Exception in getPostedVideos:', error);
      console.log('💥 Error message:', error.message);
      console.log('💥 Error stack:', error.stack);
      setVideos([]);
    } finally {
      setIsLoadingVideos(false);
      setReelsLoading(false);
      console.log('🏁 getPostedVideos completed, flags reset');
    }
  };  const postToggleLike = async(postId)=>{
    const updatedVideos = videos.map((video) => {
      if (video.id === postId) {
        return {
          ...video,
          is_like: !video.is_like,
          likes: video.is_like
            ? video.likes - 1
            : video.likes + 1,
        };
      }
      return video;
    });
    setVideos(updatedVideos);
    const result = await likePost(navigation, {post_id: postId});
    if (result[0] != 200){
      const updatedVideos = videos.map((video) => {
        if (video.id === postId) {
          return {
            ...video,
            is_like: !video.is_like,
            likes: video.is_like
              ? video.likes - 1
              : video.likes + 1,
          };
        }
        return video;
      });
      setVideos(updatedVideos);
    }
  };

  useFocusEffect(
    useCallback(() => {
      console.log('🎯 Screen focused, userId:', userId);
      console.log('🎯 Route params - value:', value, 'vId:', vId);
      
      // Only fetch user if we don't have userId yet
      if (!userId){
        console.log('⏳ No userId, calling fetchUser first');
        fetchUser();
      } else {
        console.log('✅ UserId exists:', userId);
        // Don't call getPostedVideos here since useEffect will handle it
      }
      
      return () => {
        console.log('🔄 Screen unfocused - keeping userId for stability');
        // Don't clear userId to prevent video disappearing
      };
    }, [userId]) // Add userId to dependency to prevent stale closures
  );

  const [isLoadingVideos, setIsLoadingVideos] = useState(false);

  useEffect(()=>{
    console.log('🔄 useEffect triggered by userId change:', userId);
    
    // Prevent multiple simultaneous API calls
    if (userId && !isLoadingVideos) {
      console.log('✅ UserId available and not loading, calling getPostedVideos from useEffect');
      getPostedVideos();
    } else if (isLoadingVideos) {
      console.log('⏳ Already loading videos, skipping duplicate call');
    }
  }, [userId]);

  const getPostLikes = async(id)=>{
    setLikesLoading(true);
    const result = await postLikes(navigation, id);
    if (result[0] === 200){
      setLikes(result[1]);
    }
    else{
      let errorMsg;
      if (typeof (result[1]) === 'object') {
          const firstKey = Object.keys(result[1])[0];
          errorMsg = result[1][firstKey];
      }
      else {
          errorMsg = result[1];
      }
      ToastAndroid.show(errorMsg, ToastAndroid.SHORT);
    }
    setLikesLoading(false);
  };

  const getPostComments = async(id)=>{
    setCommentsLoading(true);
    const result = await postComments(navigation, id);
    if (result[0] === 200){
      setComments(result[1]);
    }
    else{
      let errorMsg;
      if (typeof (result[1]) === 'object') {
          const firstKey = Object.keys(result[1])[0];
          errorMsg = result[1][firstKey];
      }
      else {
          errorMsg = result[1];
      }
      ToastAndroid.show(errorMsg, ToastAndroid.SHORT);
    }
    setCommentsLoading(false);
  };

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems.length > 0) {
      setCurrentIndex(viewableItems[0].index);
      setPaused(false)
    }
  });

  const viewConfigRef = { viewAreaCoveragePercentThreshold: 50 };

  useEffect(() => {
    if (!isFocused) {
      setPaused(true);
    }
  }, [isFocused]);

  const addComment = async () => {
    if (newComment.trim()) {
      setCommentAdding(true);
      const result = await postComment(navigation, {post: commentsModalVisible, content: newComment});
      if (result[0] === 201){
        setComments((prevComments) => [
          { id: result[1].id, content: newComment, profile_pic: userPicture, username: 'avajay201' },
          ...prevComments,
        ]);
        const updatedVideos = videos.map((video) => {
          if (video.id === commentsModalVisible) {
            return {
              ...video,
              comments: video.comments + 1,
            };
          }
          return video;
        });
        setVideos(updatedVideos);
      }
      else{
        ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
      }
      setNewComment('');
      setCommentAdding(false);
    }
  };

  const shareReel = async (video) => {
    try {
      await Share.share({
        message: `Check out this video: ${video.file_uri}`,
      });
    } catch (error) {
      ToastAndroid.show('Failed to share this reel.', ToastAndroid.SHORT);
    }
  };

  const showComments = (videoId) => {
    setCommentsModalVisible(videoId);
    getPostComments(videoId);
  };

  const showLikes = (videoId) => {
    getPostLikes(videoId);
    setLikesModalVisible(true);
  };

  const renderComments = useCallback(({ item, index }) => {
    return (
      <View style={styles.commentContainer}>
        <Image 
          source={getImageUrl(item.profile_image) ? {uri: getImageUrl(item.profile_image)} : require('./../../assets/images/dp.png')} 
          style={styles.commentProfilePic} 
          onError={() => console.log('Comment profile image failed to load:', getImageUrl(item.profile_image))}
        />
        <View style={styles.commentContent}>
          <Text style={styles.commentUsername}>{item.username}</Text>
          <Text style={styles.commentText}>{item.content}</Text>
        </View>
      </View>
    )
  });

  const renderLikes = useCallback(({ item, index }) => {
    return (
      <View style={styles.likeItem}>
        <View style={styles.userLikeDetails}>
          <Image
            source={getImageUrl(item.profile_image) ? {uri: getImageUrl(item.profile_image)} : require('./../../assets/images/dp.png')}
            style={styles.likeProfilePic}
            onError={() => console.log('Likes profile image failed to load:', getImageUrl(item.profile_image))}
          />
          <Text style={styles.likeUserName}>{item.username}</Text>
        </View>
        <LikeIcon width={24} height={24} />
      </View>
    )
  });

  const onRefresh = async () => {
    console.log('🔄 Manual refresh triggered');
    setRefreshing(true);
    await fetchUser();
    // getPostedVideos will be called automatically when userId updates via useEffect
    setTimeout(() => setRefreshing(false), 1000);
  };

  // Function to construct proper video URL
  const getVideoUrl = (item) => {
    if (!item) return '';
    
    let videoUrl = '';
    
    // Check different possible video property names
    if (item?.video_file) {
      videoUrl = item.video_file.includes('http') ? item.video_file : BASE_URL + (item.video_file.startsWith('/') ? item.video_file.slice(1) : item.video_file);
    } else if (item?.video_url) {
      videoUrl = item.video_url.includes('http') ? item.video_url : BASE_URL + (item.video_url.startsWith('/') ? item.video_url.slice(1) : item.video_url);
    } else if (item?.video && item?.video?.includes('media')) {
      videoUrl = item.video.includes('http') ? item.video : BASE_URL + (item.video.startsWith('/') ? item.video.slice(1) : item.video);
    } else if (item?.file_uri) {
      videoUrl = item.file_uri.includes('http') ? item.file_uri : BASE_URL + (item.file_uri.startsWith('/') ? item.file_uri.slice(1) : item.file_uri);
    }
    
    return videoUrl;
  };

  const renderVideo = useCallback(({ item, index }) => {
    const videoUrl = getVideoUrl(item);
    
    return (
      <View style={styles.videoContainer}>
        {loading && <ActivityIndicator size="large" color="white" style={{ position: 'absolute', zIndex: 1 }} />}

        <Video
          source={{ uri: videoUrl }}
          style={{ height: '100%', width: '100%' }}
          resizeMode="cover"
          onLoadStart={() => setLoading(true)}
          onLoad={() => setLoading(false)}
          paused={index !== currentIndex || paused}
          repeat
          muted={isMuted}
        />

        {!loading && (
          <TouchableOpacity 
            onPress={() => setPaused(!paused)} 
            style={styles.playPauseButton}
            activeOpacity={0.7}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
              style={styles.playButtonGradient}>
              <Icon
                name={paused ? 'play-arrow' : 'pause'}
                size={50}
                color="white"
              />
            </LinearGradient>
          </TouchableOpacity>
        )}

        <LinearGradient
          colors={['transparent', 'rgba(0,0,0,0.6)', 'rgba(0,0,0,0.8)']}
          style={styles.userInfoGradient}>
          <View style={styles.userInfoContainer}>
            <View style={styles.avatarContainer}>
              <LinearGradient
                colors={['#667eea', '#764ba2']}
                style={styles.avatarBorder}>
                <Image
                  source={getImageUrl(item.profile_image) ? {uri: getImageUrl(item.profile_image)} : require('./../../assets/images/dp.png')}
                  style={styles.avatar}
                  onError={() => console.log('Avatar image failed to load:', getImageUrl(item.profile_image))}
                />
              </LinearGradient>
            </View>
            <View style={styles.userInfo}>
              <TouchableOpacity onPress={()=> navigation.navigate('Profile', {username: item.username})}>
                <Text style={styles.username}>{item.username}</Text>
                <View style={styles.competitionTag}>
                  <LinearGradient
                    colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                    style={styles.tagGradient}>
                    <Text style={styles.competitionId}>#{item.comp_id}</Text>
                  </LinearGradient>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </LinearGradient>

        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onLongPress={()=>showLikes(item.id)} 
            onPress={() => postToggleLike(item.id)}
            activeOpacity={0.7}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
              style={styles.actionButtonGradient}>
              {item.is_like ? <VotedIcon width={28} height={28} /> : <VoteIcon width={28} height={28} />}
            </LinearGradient>
            <Text style={styles.actionText}>{item.likes}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => showComments(item.id)}
            activeOpacity={0.7}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons name="comment-outline" size={28} color="white" />
            </LinearGradient>
            <Text style={styles.actionText}>{item.comments}</Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => shareReel(item)}
            activeOpacity={0.7}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons name="share-variant" size={28} color="white" />
            </LinearGradient>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => setIsMuted(!isMuted)}
            activeOpacity={0.7}>
            <LinearGradient
              colors={['rgba(255,255,255,0.25)', 'rgba(255,255,255,0.15)']}
              style={styles.actionButtonGradient}>
              <MaterialCommunityIcons 
                name={isMuted ? "volume-off" : "volume-high"} 
                size={28} 
                color="white" 
              />
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </View>
    )
  });

  const slideAnim = useRef(new Animated.Value(500)).current;
  useEffect(() => {
    if (commentsModalVisible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 500,
        duration: 100,
        useNativeDriver: true,
      }).start(() => {
        setCommentsModalVisible(false);
      });
    }
  }, [commentsModalVisible]);

  useEffect(() => {
    if (likesModalVisible) {
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 300,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: 500,
        duration: 100,
        useNativeDriver: true,
      }).start(() => {
        setLikesModalVisible(false);
      });
    }
  }, [likesModalVisible]);

  const closeLikeModalWithSlideDown = () => {
    Animated.timing(slideAnim, {
      toValue: 500,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      setLikesModalVisible(false);
    });
  };

  const closeCommentModalWithSlideDown = () => {
    Animated.timing(slideAnim, {
      toValue: 500,
      duration: 100,
      useNativeDriver: true,
    }).start(() => {
      setCommentsModalVisible(false);
    });
  };

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#B94EA0" translucent={false} />
      
      {/* Modern Back Button */}
      <View style={styles.backButtonContainer}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <LinearGradient
            colors={['rgba(0,0,0,0.6)', 'rgba(0,0,0,0.4)']}
            style={styles.backButtonGradient}>
            <Icon name="arrow-back" size={24} color="white" />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={['#B94EA0']} /> */}
      {!reelsLoading && videos?.length > 0 && <FlatList
        data={videos}
        pagingEnabled
        snapToInterval={height}
        snapToAlignment="start"
        decelerationRate="fast"
        horizontal={false}
        keyExtractor={(item) => item.id.toString()}
        renderItem={renderVideo}
        onViewableItemsChanged={onViewableItemsChanged.current}
        viewabilityConfig={viewConfigRef}
        refreshing={refreshing} // Show the refresh spinner
        onRefresh={onRefresh} // Trigger the refresh
      />}

      {!reelsLoading && videos?.length === 0 &&
      <View style={styles.noVideosContainer}>
        <View style={styles.iconWrapper}>
          <LinearGradient
            colors={['#667eea', '#764ba2']}
            style={styles.emptyIconGradient}>
            <Icon name="videocam-outline" size={50} color="white" />
          </LinearGradient>
        </View>
        <Text style={styles.noVideosText}>
          No videos available for this competition. Be the first to share your experience!
        </Text>
      </View>
      }

      <Modal animationType="none" visible={commentsModalVisible ? true : false} onRequestClose={closeCommentModalWithSlideDown}>
        <Animated.View style={[styles.commentModalOverlay, { transform: [{ translateY: slideAnim }] }]}>
          <TouchableOpacity onPress={closeCommentModalWithSlideDown} style={styles.commentModalCloseIcon}>
            <Icon name="close" size={30} color="white" />
          </TouchableOpacity>
          
          {commentsLoading ? (
            <View style={styles.loaderContainer}>
              <ActivityIndicator size="large" color="white" />
            </View>
          ) : comments.length === 0 ? (
            <View style={styles.noLikesContainer}>
              <Text style={styles.noLikesText}>No Comments!</Text>
            </View>
          ) : (
            <FlatList
              data={comments}
              keyExtractor={(comment) => comment.id.toString()}
              renderItem={renderComments}
            />
          )}

          <View style={styles.addCommentContainer}>
            <TextInput
              placeholder="Add a comment..."
              placeholderTextColor="gray"
              value={newComment}
              editable={!commentAdding && !commentsLoading}
              onChangeText={setNewComment}
              style={styles.commentInput}
            />
            <TouchableOpacity disabled={!newComment.trim() || commentAdding ? true : false} onPress={addComment} style={[styles.addCommentBtn, {backgroundColor:  commentAdding || !newComment.trim() ? 'gray' : 'white'}]}>
              {
                commentAdding ? 
                <ActivityIndicator size="small" color='white'></ActivityIndicator>
                :
                <Icon name="send" size={30} color={!newComment.trim() ? 'white' : "#B94EA0"} />
              }
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Modal>

      <Modal visible={likesModalVisible} onRequestClose={closeLikeModalWithSlideDown}>
      <Animated.View style={[styles.likesModalOverlay, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.likesHeaderContainer}>
          <Text style={styles.likesTitle}>Likes</Text>
          <TouchableOpacity onPress={closeLikeModalWithSlideDown} style={styles.likesModalCloseButton}>
            <Icon name="close" size={30} color="white" />
          </TouchableOpacity>
          <Text style={styles.likesCount}>{likes.length}</Text>
        </View>

        {likesLoading ? (
          <View style={styles.loaderContainer}>
            <ActivityIndicator size="large" color="white" />
          </View>
        ) : likes.length === 0 ? (
          <View style={styles.noLikesContainer}>
            <Text style={styles.noLikesText}>No Likes!</Text>
          </View>
        ) : (
          <FlatList
            data={likes}
            keyExtractor={(like) => like.id.toString()}
            renderItem={renderLikes}
            contentContainerStyle={styles.flatListContent}
          />
        )}
      </Animated.View>
    </Modal>

    <Modal transparent={true} animationType="fade" visible={reelsLoading}>
        <View style={styles.reelsLoaderContainer}>
          <ActivityIndicator size="large" color='#B94EA0' />
        </View>
    </Modal>
    </>
  );
};


const styles = StyleSheet.create({
  backButtonContainer: {
    position: 'absolute',
    top: 40,
    left: 20,
    zIndex: 20,
  },
  backButton: {
    borderRadius: 25,
  },
  backButtonGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoContainer: {
    height,
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
    backgroundColor: '#000',
  },
  playPauseButton: {
    position: 'absolute',
    top: height / 2 - 40,
    alignSelf: 'center',
    zIndex: 3,
  },
  playButtonGradient: {
    width: 80,
    height: 80,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.3)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  userInfoGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 150,
    zIndex: 3,
    justifyContent: 'flex-end',
    paddingBottom: "20%",
  },
  userInfoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  avatarContainer: {
    marginRight: 15,
  },
  avatarBorder: {
    width: 50,
    height: 50,
    borderRadius: 25,
    padding: 2,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatar: {
    width: 46,
    height: 46,
    borderRadius: 23,
  },
  userInfo: {
    flex: 1,
  },
  username: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  competitionTag: {
    alignSelf: 'flex-start',
  },
  tagGradient: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  competitionId: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  actionsContainer: {
    position: 'absolute',
    bottom: 40,
    right: 15,
    alignItems: 'center',
    zIndex: 3,
  },
  actionButton: {
    marginBottom: 12,
    alignItems: 'center',
  },
  actionButtonGradient: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    marginBottom: 5,
  },
  actionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.5)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  noVideosContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 60,
    paddingHorizontal: 40,
    backgroundColor: '#f8f9fa',
    marginTop: 50,
  },
  iconWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 20,
  },
  emptyIconGradient: {
    width: 100,
    height: 100,
    borderRadius: 50,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 4},
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  noVideosText: {
    fontSize: 16,
    color: '#7f8c8d',
    textAlign: 'center',
    fontWeight: '500',
    lineHeight: 24,
  },
  commentModalOverlay: {
    flex: 1,
    marginTop: 250,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  commentModalCloseIcon: {
    alignSelf: 'flex-end',
    marginBottom: 10,
  },
  commentContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 10,
    borderBottomWidth: 0.5,
    borderBottomColor: 'gray',
  },
  commentProfilePic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'gray',
    marginRight: 10,
  },
  commentContent: {
    flex: 1,
  },
  commentUsername: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  commentText: {
    color: 'white',
    fontSize: 14,
    marginTop: 2,
  },
  addCommentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    borderTopWidth: 0.5,
    borderTopColor: 'gray',
    paddingTop: 10,
  },
  commentInput: {
    flex: 1,
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 20,
    marginRight: 10,
  },
  addCommentBtn: {
    borderRadius: 20,
    padding: 7,
  },
  likesModalOverlay: {
    flex: 1,
    marginTop: 250,
    backgroundColor: 'rgba(0,0,0,0.8)',
    padding: 20,
  },
  likesHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 30,
    paddingLeft: 20,
    paddingRight: 15,
  },
  likesTitle: {
    color: 'white',
    fontSize: 20,
    fontWeight: 'bold',
  },
  likesModalCloseButton: {
    position: 'absolute',
    top: -50,
    right: -10,
    padding: 10,
  },
  likesCount: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
    marginRight: 10,
  },
  flatListContent: {
    paddingBottom: 20,
  },
  likeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#333',
    padding: 10,
    marginVertical: 5,
    borderRadius: 10,
  },
  userLikeDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likeProfilePic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    marginRight: 5,
  },
  likeUserName: {
    color: 'white',
    fontSize: 16,
    marginLeft: 10,
  },
  likeIcon: {
    marginRight: 10,
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  reelsLoaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
  },
  noLikesContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noLikesText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
});

export default Reels;
