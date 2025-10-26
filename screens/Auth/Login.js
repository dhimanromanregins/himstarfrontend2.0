import React, { useState, useCallback, useRef } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, Image, Animated, Modal, ActivityIndicator, BackHandler, ToastAndroid, useColorScheme, Easing, Platform, KeyboardAvoidingView, Dimensions } from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import googleIcon from '../../assets/images/google-img.png';
import { useFocusEffect } from '@react-navigation/native';
import { userLogin, userGoogleRegistration } from '../../actions/ApiActions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { GoogleSignin } from '@react-native-google-signin/google-signin';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');


const Login = ({ navigation }) => {
  const [backPressedOnce, setBackPressedOnce] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState({});
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    React.useCallback(() => {
      // Entrance animation
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start();
      
      const backAction = () => {
        if (backPressedOnce) {
          BackHandler.exitApp();
          return true;
        }
        setBackPressedOnce(true);
        ToastAndroid.show('Press back again to exit', ToastAndroid.SHORT);

        setTimeout(() => setBackPressedOnce(false), 2000);
        return true;
      };

      const backHandler = BackHandler.addEventListener(
        'hardwareBackPress',
        backAction
      );

      return () => {
        backHandler.remove();
        fadeAnim.setValue(0);
        slideAnim.setValue(30);
      };
    }, [backPressedOnce, fadeAnim, slideAnim])
  );

  useFocusEffect(
    useCallback(() => {
      return () => {
        setUsername('');
        setPassword('');
        setShowPassword(false);
        setErrors({});
        setLoading(false);
      };
    }, [])
  );

  const validateStep = () => {
    const newErrors = {};
    if (!username) {
      newErrors.username = 'Username is required.';
    }
    if (!password){
      newErrors.password = 'Password is required.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleLogin = async() => {
    // Button press animation
    Animated.sequence([
      Animated.timing(buttonScale, {
        toValue: 0.95,
        duration: 100,
        useNativeDriver: true,
      }),
      Animated.timing(buttonScale, {
        toValue: 1,
        duration: 100,
        useNativeDriver: true,
      }),
    ]).start();
    
    if (!validateStep()) {
      // Shake animation for validation errors
      const shakeAnim = new Animated.Value(0);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
      return;
    }
    
    setLoading(true);
    const result = await userLogin({username_or_email: username, password: password});
    let errorMsg;
    if (result[0] === 200) {
      await AsyncStorage.setItem('AuthToken', result[1]?.access ?? '');
      await AsyncStorage.setItem('AuthUser', result[1]?.username ?? '');
      await AsyncStorage.setItem('AuthId', String(result[1]?.user_id ?? ''));
      await AsyncStorage.setItem('RegAuthId', String(result[1]?.reg_user_id ?? ''));
      await AsyncStorage.setItem('AuthEmail', result[1]?.email ?? '');
      await AsyncStorage.setItem('AuthName', result[1]?.name ?? '');
      await AsyncStorage.setItem('AuthPhone', result[1]?.phone ?? '');
      await AsyncStorage.setItem('AuthImage', result[1]?.profile_image ?? '');
      ToastAndroid.show('Login successfully.', ToastAndroid.SHORT);
      setLoading(false);
      navigation.navigate('HomeTabs');
    }
    else {
      if (typeof (result[1]) === 'object') {
        const firstKey = Object.keys(result[1])[0];
        errorMsg = result[1][firstKey];
      }
      else {
        errorMsg = result[1];
      }
      ToastAndroid.show(typeof(errorMsg) == 'object' ? errorMsg[0] : errorMsg, ToastAndroid.SHORT);
    };
    setLoading(false);
  };

  const handleGoogleSignIn = async() => {
    try {
      // Debug Google Sign-In setup
      console.log('=== Starting Google Login Debug ===');
      console.log('Current configuration check...');
      
      // Check current configuration
      try {
        const currentUser = await GoogleSignin.getCurrentUser();
        console.log('Current user:', currentUser);
      } catch (configError) {
        console.log('No current user or config error:', configError.message);
      }
      
      // Wait a moment to ensure GoogleSignin is fully initialized
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if GoogleSignin object exists and has required methods
      console.log('GoogleSignin object exists:', !!GoogleSignin);
      console.log('GoogleSignin methods available:');
      console.log('- configure:', typeof GoogleSignin.configure === 'function');
      console.log('- signIn:', typeof GoogleSignin.signIn === 'function');
      console.log('- signOut:', typeof GoogleSignin.signOut === 'function');
      console.log('- hasPlayServices:', typeof GoogleSignin.hasPlayServices === 'function');
      
      if (typeof GoogleSignin.signIn !== 'function') {
        throw new Error('Google Sign-In library not properly initialized. Please restart the app and try again.');
      }
      
      // Check if Google Play Services are available (with error handling)
      let hasPlayServices = true;
      try {
        if (typeof GoogleSignin.hasPlayServices === 'function') {
          hasPlayServices = await GoogleSignin.hasPlayServices({ 
            showPlayServicesUpdateDialog: true 
          });
        }
        console.log('Play Services available:', hasPlayServices);
      } catch (playServicesError) {
        console.log('Play Services check error:', playServicesError.message);
        hasPlayServices = false;
      }
      
      if (!hasPlayServices) {
        ToastAndroid.show('Google Play Services not available. Please install or update Google Play Services.', ToastAndroid.LONG);
        return;
      }
      
      console.log('Starting Google Sign-In flow...');
      setLoading(true);
      
      // Sign out any existing user first (with error handling)
      try {
        if (typeof GoogleSignin.signOut === 'function') {
          await GoogleSignin.signOut();
          console.log('Previous Google session signed out');
        }
      } catch (signOutError) {
        console.log('Sign out error (can be ignored):', signOutError.message);
      }
      
      // Attempt Google Sign-In
      console.log('Calling GoogleSignin.signIn()...');
      const userInfo = await GoogleSignin.signIn();
      console.log('Google Sign-In success:', {
        type: userInfo?.type,
        hasIdToken: !!userInfo?.data?.idToken,
        email: userInfo?.data?.user?.email,
        fullResponse: userInfo
      });
      
      // Check if user cancelled
      if (userInfo?.type === 'cancelled') {
        console.log('User cancelled Google Sign-In');
        setLoading(false);
        return;
      }
      
      // Validate userInfo structure
      if (!userInfo?.data?.idToken) {
        console.error('Missing idToken in userInfo:', userInfo);
        ToastAndroid.show('Google authentication failed. No authentication token received.', ToastAndroid.LONG);
        setLoading(false);
        return;
      }
      
      console.log('Sending authentication to backend...');
      console.log('Token preview:', userInfo.data.idToken.substring(0, 50) + '...');
      
      // Send token to backend
      const result = await userGoogleRegistration({token: userInfo.data.idToken});
      console.log('Backend response:', {
        status: result[0],
        hasData: !!result[1],
        dataKeys: result[1] ? Object.keys(result[1]) : []
      });
      
      if (result[0] === 200 || result[0] === 201) {
        // Success - store user data
        const userData = result[1];
        await AsyncStorage.setItem('AuthToken', userData?.access ?? '');
        await AsyncStorage.setItem('AuthUser', userData?.username ?? '');
        await AsyncStorage.setItem('AuthId', String(userData?.user_id ?? ''));
        await AsyncStorage.setItem('RegAuthId', String(userData?.reg_user_id ?? ''));
        await AsyncStorage.setItem('AuthEmail', userData?.email ?? '');
        await AsyncStorage.setItem('AuthName', userData?.name ?? '');
        await AsyncStorage.setItem('AuthPhone', userData?.phone ?? '');
        await AsyncStorage.setItem('AuthImage', userData?.profile_image ?? '');
        
        ToastAndroid.show('Login successful!', ToastAndroid.SHORT);
        navigation.navigate('HomeTabs');
      } else {
        // Handle backend errors
        let errorMsg = 'Login failed';
        
        if (typeof result[1] === 'object' && result[1]) {
          const firstKey = Object.keys(result[1])[0];
          errorMsg = result[1][firstKey];
        } else if (result[1]) {
          errorMsg = result[1];
        }
        
        const displayMsg = typeof errorMsg === 'object' ? errorMsg[0] : errorMsg;
        console.error('Backend error:', { status: result[0], message: displayMsg });
        ToastAndroid.show(displayMsg || 'Login failed. Please try again.', ToastAndroid.LONG);
      }
    } catch (error) {
      console.error('Google Login Error:', error);
      
      // Simple error handling
      let errorMessage = 'Google Sign-In failed. Please try again.';
      
      if (error.code) {
        switch (error.code) {
          case 12501: // User cancelled
            errorMessage = 'Sign-In cancelled.';
            break;
          case 7: // Network error
            errorMessage = 'Network error. Please check your connection.';
            break;
          default:
            errorMessage = `Google Sign-In error: ${error.message}`;
        }
      }
      
      ToastAndroid.show(errorMessage, ToastAndroid.LONG);
    } finally {
      setLoading(false);
    }
  };

  return (
    <LinearGradient
      colors={['#667eea', '#764ba2']}
      style={styles.gradientBackground}
    >
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
      >
        {/* Background Decorative Elements */}
        <View style={styles.decorativeElements}>
          <Animated.View style={[
            styles.floatingCircle1,
            {
              transform: [
                {
                  rotate: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '360deg'],
                  }),
                },
              ],
            },
          ]} />
          <Animated.View style={[
            styles.floatingCircle2,
            {
              transform: [
                {
                  rotate: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: ['0deg', '-180deg'],
                  }),
                },
              ],
            },
          ]} />
        </View>

        <Animated.View 
          style={[
            styles.container,
            {
              opacity: fadeAnim,
              transform: [{ translateY: slideAnim }]
            }
          ]}
        >
          {/* Header Section */}
          <View style={styles.headerSection}>
            <Animated.Text style={[
              styles.welcomeText,
              {
                transform: [{
                  scale: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                }],
              },
            ]}>
              Welcome Back
            </Animated.Text>
            <Text style={styles.subtitleText}>Sign in to continue your journey</Text>
          </View>

          {/* Glass Card Container */}
          <Animated.View style={[
            styles.glassCard,
            {
              transform: [{
                scale: fadeAnim.interpolate({
                  inputRange: [0, 1],
                  outputRange: [0.9, 1],
                }),
              }],
            },
          ]}>
            {/* Input Fields */}
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Email</Text>
              <View style={styles.inputWrapper}>
                <Icon name="email" size={20} color="#667eea" style={styles.inputIcon} />
                <TextInput
                  style={styles.modernInput}
                  value={username}
                  onChangeText={(text)=>{ setErrors({ ...errors, ['username']: '' }); setUsername(text)}}
                  maxLength={150}
                  placeholder="Enter your email"
                  placeholderTextColor="rgba(0,0,0,0.5)"
                  keyboardType="email-address"
                />
              </View>
              {errors.username && (
                <Animated.Text style={styles.errorText}>
                  {errors.username}
                </Animated.Text>
              )}
            </View>

            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Password</Text>
              <View style={styles.inputWrapper}>
                <Icon name="lock" size={20} color="#667eea" style={styles.inputIcon} />
                <TextInput
                  style={styles.modernInput}
                  value={password}
                  onChangeText={(text)=>{ setErrors({ ...errors, ['password']: '' }); setPassword(text)}}
                  secureTextEntry={!showPassword}
                  maxLength={50}
                  placeholder="Enter your password"
                  placeholderTextColor="rgba(0,0,0,0.5)"
                />
                <TouchableOpacity 
                  onPress={() => setShowPassword(!showPassword)} 
                  style={styles.eyeIconContainer}
                >
                  <Icon
                    name={showPassword ? 'visibility' : 'visibility-off'}
                    size={20}
                    color="#667eea"
                  />
                </TouchableOpacity>
              </View>
              {errors.password && (
                <Animated.Text style={styles.errorText}>
                  {errors.password}
                </Animated.Text>
              )}
            </View>

            {/* Login Button */}
            <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
              <TouchableOpacity 
                style={styles.loginButton} 
                onPress={handleLogin}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#B94EA0', '#667eea']}
                  style={styles.loginButtonGradient}
                  start={{x: 0, y: 0}}
                  end={{x: 1, y: 0}}
                >
                  <Text style={styles.loginButtonText}>Sign In</Text>
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>

            {/* Sign Up Link */}
            <TouchableOpacity 
              onPress={() => navigation.navigate('Register')}
              style={styles.signUpContainer}
            >
              <Text style={styles.signUpText}>
                Don't have an account? 
                <Text style={styles.signUpLink}> Create Account</Text>
              </Text>
            </TouchableOpacity>

            {/* Divider */}
            <View style={styles.dividerContainer}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>OR</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Google Sign In */}
            <TouchableOpacity 
              style={styles.googleButton} 
              onPress={handleGoogleSignIn}
              activeOpacity={0.9}
            >
              <View style={styles.googleButtonContent}>
                <Image source={googleIcon} style={styles.googleIcon} />
                <Text style={styles.googleButtonText}>Continue with Google</Text>
              </View>
            </TouchableOpacity>
          </Animated.View>
        </Animated.View>

        {/* Loading Modal */}
        <Modal transparent={true} animationType="fade" visible={loading}>
          <View style={styles.modalOverlay}>
            <Animated.View style={[
              styles.loadingContainer,
              {
                transform: [{
                  scale: fadeAnim.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0.8, 1],
                  }),
                }],
              },
            ]}>
              <ActivityIndicator size="large" color='#B94EA0' />
              <Text style={styles.loadingText}>Signing you in...</Text>
            </Animated.View>
          </View>
        </Modal>
      </KeyboardAvoidingView>
    </LinearGradient>
  );
};

const styles = StyleSheet.create({
  gradientBackground: {
    flex: 1,
  },
  decorativeElements: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  floatingCircle1: {
    position: 'absolute',
    top: -50,
    right: -50,
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
  },
  floatingCircle2: {
    position: 'absolute',
    bottom: -100,
    left: -75,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  container: {
    flex: 1,
    paddingHorizontal: 25,
    paddingTop: 80,
    paddingBottom: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 40,
  },
  welcomeText: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: 'DMSans_700Bold',
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    fontFamily: 'DMSans_400Regular',
  },
  glassCard: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 25,
    padding: 25,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 20,
    },
    shadowOpacity: 0.25,
    shadowRadius: 25,
    elevation: 20,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
    marginLeft: 5,
    fontFamily: 'DMSans_600SemiBold',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(102, 126, 234, 0.05)',
    borderRadius: 15,
    borderWidth: 1,
    borderColor: 'rgba(102, 126, 234, 0.2)',
    paddingHorizontal: 15,
    height: 55,
  },
  inputIcon: {
    marginRight: 12,
  },
  modernInput: {
    flex: 1,
    fontSize: 16,
    color: '#333',
    fontFamily: 'DMSans_400Regular',
  },
  eyeIconContainer: {
    padding: 5,
  },
  errorText: {
    color: '#ff4757',
    fontSize: 12,
    marginTop: 5,
    marginLeft: 5,
    fontFamily: 'DMSans_400Regular',
  },
  loginButton: {
    marginTop: 10,
    marginBottom: 20,
    borderRadius: 15,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: '#B94EA0',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.3,
    shadowRadius: 12,
  },
  loginButtonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  signUpContainer: {
    alignItems: 'center',
    marginBottom: 25,
  },
  signUpText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'DMSans_400Regular',
  },
  signUpLink: {
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  dividerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.1)',
  },
  dividerText: {
    marginHorizontal: 15,
    fontSize: 14,
    color: '#666',
    fontWeight: '600',
    fontFamily: 'DMSans_600SemiBold',
  },
  googleButton: {
    borderRadius: 15,
    borderWidth: 2,
    borderColor: 'rgba(102, 126, 234, 0.2)',
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingVertical: 14,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.1,
    shadowRadius: 8,
  },
  googleButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  googleIcon: {
    width: 24,
    height: 24,
    marginRight: 12,
  },
  googleButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'DMSans_600SemiBold',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingContainer: {
    backgroundColor: 'white',
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    minWidth: 150,
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 10,
    },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#333',
    fontWeight: '600',
    fontFamily: 'DMSans_600SemiBold',
  },
});

export default Login;
