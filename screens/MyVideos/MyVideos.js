import React, { useState, useRef, useEffect, useCallback } from 'react';
import { View, Text, FlatList, ActivityIndicator, Animated, Dimensions, TouchableOpacity, Image, Modal, TextInput, StyleSheet, Share, ToastAndroid, StatusBar, SafeAreaView } from 'react-native';
import Video from 'react-native-video';
import { useIsFocused } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import LinearGradient from 'react-native-linear-gradient';
import { userVideos, postLikes, likePost, postComments, postComment } from '../../actions/ApiActions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { BASE_URL } from '../../actions/APIs';
import VoteIcon from './../../assets/images/vote.svg';
import VotedIcon from './../../assets/images/voted.svg';


const { height } = Dimensions.get('window');

const MyVideo = ({ route, navigation }) => {
  const { vId } = route.params;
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
  const [commentAdding, setCommentAdding] = useState(false);
  const [userPicture, setUserPicture] = useState(null);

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
    const id = await AsyncStorage.getItem('RegAuthId');
    const userPic = await AsyncStorage.getItem('AuthImage');
    setUserPicture(userPic);
    setUserId(id);
  };

  const getPostedVideos = async()=>{
    setReelsLoading(true);
    const result = await userVideos(navigation);
    if (result[0] === 200){
      console.log('vId>>>>', result[1]);
      if (vId){
        const specificVideo = result[1].find(video => video.id === vId);
        const otherVideos = result[1].filter(video => video.id !== vId);
        const reorderedVideos = specificVideo ? [specificVideo, ...otherVideos] : result[1];
        setVideos(reorderedVideos);
      }
      else{
        setVideos(result[1]);
      }
    }
    if (userId){
      setReelsLoading(false);
    }
  };

  const postToggleLike = async(postId)=>{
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
      console.log('***********vId**********', vId);
      if (userId){
        getPostedVideos();
      }
      else{
        fetchUser();
      }
      return () => {
      };
    }, [])
  );

  useEffect(()=>{
    getPostedVideos();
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
      console.log('userPicture>>', userPicture);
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
        <Icon name="favorite" size={24} color="red" style={styles.likeIcon} />
      </View>
    )
  });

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
              <Text style={styles.username}>{item.username}</Text>
              <View style={styles.competitionTag}>
                <LinearGradient
                  colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                  style={styles.tagGradient}>
                  <Text style={styles.competitionId}>#{item.comp_id}</Text>
                </LinearGradient>
              </View>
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
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      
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

      {!reelsLoading && videos?.length > 0 && 
        <View style={styles.fullScreenContainer}>
          <FlatList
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
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.flatListContainer}
          />
        </View>
      }

      {!reelsLoading && videos?.length === 0 &&
        <View style={styles.fullScreenContainer}>
          <LinearGradient
            colors={['#667eea', '#764ba2', '#f093fb']}
            style={styles.noVideosGradient}>
            <View style={styles.noVideosContainer}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.noVideosIconContainer}>
                <MaterialCommunityIcons name="video-off-outline" size={60} color="white" />
              </LinearGradient>
              <Text style={styles.noVideosText}>No Videos Found</Text>
              <Text style={styles.noVideosSubText}>Start creating amazing content to see your videos here!</Text>
            </View>
          </LinearGradient>
        </View>
      }

      <Modal animationType="none" visible={commentsModalVisible ? true : false} onRequestClose={closeCommentModalWithSlideDown}>
        <Animated.View style={[styles.commentModalOverlay, { transform: [{ translateY: slideAnim }] }]}>
          <LinearGradient
            colors={['#1a1a2e', '#16213e', '#0f3460']}
            style={styles.modalGradientContainer}>
            <TouchableOpacity onPress={closeCommentModalWithSlideDown} style={styles.commentModalCloseIcon}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.closeButtonGradient}>
                <Icon name="close" size={24} color="white" />
              </LinearGradient>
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
              editable={!commentAdding && !commentsLoading}
              value={newComment}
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
          </LinearGradient>
        </Animated.View>
      </Modal>

      <Modal visible={likesModalVisible} onRequestClose={closeLikeModalWithSlideDown}>
      <Animated.View style={[styles.likesModalOverlay, { transform: [{ translateY: slideAnim }] }]}>
        <LinearGradient
          colors={['#667eea', '#764ba2', '#f093fb']}
          style={styles.modalGradientContainer}>
          <View style={styles.likesHeaderContainer}>
            <Text style={styles.likesTitle}>Likes</Text>
            <TouchableOpacity onPress={closeLikeModalWithSlideDown} style={styles.likesModalCloseButton}>
              <LinearGradient
                colors={['rgba(255,255,255,0.2)', 'rgba(255,255,255,0.1)']}
                style={styles.closeButtonGradient}>
                <Icon name="close" size={24} color="white" />
              </LinearGradient>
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
        </LinearGradient>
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
  fullScreenContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  flatListContainer: {
    flexGrow: 1,
  },
  backButtonContainer: {
    position: 'absolute',
    top: 50,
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
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 5,
    elevation: 5,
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
    height: 200,
    zIndex: 3,
    justifyContent: 'flex-end',
    paddingBottom: 20,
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
    marginBottom: 20,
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
  noVideos: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 100,
  },
  noVideosText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  commentModalOverlay: {
    flex: 1,
    marginTop: 200,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
  },
  commentModalCloseIcon: {
    alignSelf: 'flex-end',
    marginBottom: 15,
    marginTop: 10,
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
  modalGradientContainer: {
    flex: 1,
    padding: 20,
  },
  closeButtonGradient: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  addCommentContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  commentInput: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.9)',
    padding: 12,
    borderRadius: 25,
    marginRight: 12,
    fontSize: 16,
    color: '#333',
  },
  addCommentBtn: {
    borderRadius: 25,
    padding: 12,
  },
  likesModalOverlay: {
    flex: 1,
    marginTop: 200,
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    overflow: 'hidden',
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
    paddingBottom: 50,
  },
  likeItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'rgba(255,255,255,0.1)',
    padding: 15,
    marginVertical: 6,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  userLikeDetails: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  likeProfilePic: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    marginRight: 12,
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  likeUserName: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  likeIcon: {
    marginRight: 5,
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
    textAlign: 'center',
  },
  commentContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  commentProfilePic: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginRight: 12,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  commentContent: {
    flex: 1,
  },
  commentUsername: {
    color: 'white',
    fontSize: 15,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  commentText: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 14,
    lineHeight: 20,
  },
  likesHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 20,
    marginTop: 10,
    paddingHorizontal: 5,
  },
  likesTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  likesModalCloseButton: {
    padding: 5,
  },
  likesCount: {
    color: 'white',
    fontSize: 18,
    fontWeight: '600',
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  noVideosGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  noVideosContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 40,
  },
  noVideosIconContainer: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 30,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  noVideosText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    textShadowColor: 'rgba(0, 0, 0, 0.3)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  noVideosSubText: {
    color: 'rgba(255,255,255,0.8)',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  flatListContent: {
    paddingBottom: 50,
  },
});

export default MyVideo;
