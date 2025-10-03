import React, { useState, useEffect, useCallback, useRef } from 'react';
import { StyleSheet, View,Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, Keyboard, KeyboardAvoidingView, ScrollView, Image, ToastAndroid, ActivityIndicator, Modal, Animated, Easing, Platform, Dimensions, useColorScheme } from 'react-native';
import LinearGradient from 'react-native-linear-gradient';
import GlobalFont from 'react-native-global-font';
import googleIcon from '../../assets/images/google-img.png';
import { useFocusEffect } from '@react-navigation/native';
import { userRegistration, userGoogleRegistration } from '../../actions/ApiActions';
import dayjs from 'dayjs';
import DateTimePicker from 'react-native-ui-datepicker';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { GoogleSignin } from '@react-native-google-signin/google-signin';
import AsyncStorage from '@react-native-async-storage/async-storage';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');


const Register = ({ navigation }) => {
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  
  useEffect(() => {
    GlobalFont.applyGlobal('DMSans_400Regular');
  }, []);

  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    username: '',
    fullName: '',
    email: '',
    zipcode: '',
    dob: '',
    phonenumber: '',
    gender: '',
    password: '',
    confirm_password: '',
    ref_code: '',
  });
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const date = dayjs();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  
  // Animation values
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const buttonScale = useRef(new Animated.Value(1)).current;
  const stepTransitionAnim = useRef(new Animated.Value(1)).current;

  useFocusEffect(
    useCallback(() => {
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
      
      return () => {
        setFormData({
          username: '',
          fullName: '',
          email: '',
          zipcode: '',
          dob: '',
          phoneNumber: '',
          gender: '',
          password: '',
          confirmPassword: '',
        });
        setStep(1);
        setErrors({});
        setLoading(false);
        setDobPickerVisible(false);
        fadeAnim.setValue(0);
        slideAnim.setValue(50);
      };
    }, [])
  );

  const handleInputChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  const usernameRegex = /^[a-zA-Z][a-zA-Z0-9_]{5,}$/;
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9]{10}$/;
  const zipCodeRegex = /^[0-9]{1,6}$/;

  const validateStep = () => {
    const newErrors = {};
    switch (step) {
      case 1:
        if (!formData.username) {
          newErrors.username = 'Username is required.';
        } else if (!usernameRegex.test(formData.username)) {
          newErrors.username = 'Username must be at least 6 characters long and start with a letter.';
        }

        if (!formData.fullName) {
          newErrors.fullName = 'Full name is required.';
        } else if (formData.fullName.length < 3) {
          newErrors.fullName = 'Full name must be at least 3 characters long.';
        }

        if (!formData.email) {
          newErrors.email = 'Email is required.';
        } else if (!emailRegex.test(formData.email)) {
          newErrors.email = 'Please enter a valid email address.';
        }
        break;

      case 2:
        if (!formData.zipcode) {
          newErrors.zipcode = 'Zip code is required.';
        } else if (!zipCodeRegex.test(formData.zipcode)) {
          newErrors.zipcode = 'Zip code must be a 6-digit integer.';
        }

        if (!formData.dob) {
          newErrors.dob = 'Date of Birth is required.';
        }

        if (!formData.phonenumber) {
          newErrors.phonenumber = 'Phone number is required.';
        } else if (!phoneRegex.test(formData.phonenumber)) {
          newErrors.phonenumber = 'Please enter a valid 10-digit phone number.';
        }

        if (!formData.gender) newErrors.gender = 'Please select a gender.';
        break;

      case 3:
        if (!formData.password) newErrors.password = 'Password is required.';
        if (formData.password.length < 6) newErrors.confirm_password = 'Password length must be greater than or equal to 6.';
        if (!formData.confirm_password) newErrors.confirm_password = 'Confirm password is required.';
        if (formData.password !== formData.confirm_password) {
          newErrors.confirm_password = 'Passwords do not match.';
        }
        break;

      default:
        break;
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleNext = () => {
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
    
    if (validateStep()) {
      if (step < 3) {
        // Smooth step transition
        Animated.sequence([
          Animated.timing(stepTransitionAnim, {
            toValue: 0.8,
            duration: 150,
            easing: Easing.out(Easing.quad),
            useNativeDriver: true,
          }),
          Animated.timing(fadeAnim, {
            toValue: 0,
            duration: 200,
            useNativeDriver: true,
          }),
        ]).start(() => {
          setStep(step + 1);
          Animated.parallel([
            Animated.timing(fadeAnim, {
              toValue: 1,
              duration: 400,
              easing: Easing.out(Easing.back(1.1)),
              useNativeDriver: true,
            }),
            Animated.spring(stepTransitionAnim, {
              toValue: 1,
              tension: 50,
              friction: 8,
              useNativeDriver: true,
            }),
          ]).start();
        });
      } else {
        handleRegister();
      }
    } else {
      // Enhanced shake animation for validation errors
      const shakeAnim = new Animated.Value(0);
      Animated.sequence([
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start();
    }
  };

  const handleBackStep = () => {
    if (step > 1) {
      // Smooth back transition
      Animated.sequence([
        Animated.timing(stepTransitionAnim, {
          toValue: 0.8,
          duration: 150,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => {
        setStep(step - 1);
        Animated.parallel([
          Animated.timing(fadeAnim, {
            toValue: 1,
            duration: 400,
            easing: Easing.out(Easing.back(1.1)),
            useNativeDriver: true,
          }),
          Animated.spring(stepTransitionAnim, {
            toValue: 1,
            tension: 50,
            friction: 8,
            useNativeDriver: true,
          }),
        ]).start();
      });
    }
  };

  const handleRegister = async () => {
    setLoading(true);
    const result = await userRegistration(formData);
    let errorMsg;
    if (result[0] === 200) {
      ToastAndroid.show(result[1].message, ToastAndroid.SHORT);
      navigation.navigate('OtpVerify', { userData: formData });
      setLoading(false);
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
    }
    setLoading(false);
  };

  const handleGoogleRegister = async () => {
    try {
      setLoading(true);
      
      // Debug Google Sign-In setup
      console.log('=== Starting Google Registration Debug ===');
      
      // Wait a moment to ensure GoogleSignin is fully initialized
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Check if GoogleSignin object exists and has required methods
      console.log('GoogleSignin object exists:', !!GoogleSignin);
      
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
        setLoading(false);
        return;
      }
      
      console.log('Starting Google Sign-In flow...');
      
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
      
      // Send token to backend
      const result = await userGoogleRegistration({ token: userInfo.data.idToken });
      console.log('Backend response:', {
        status: result[0],
        hasData: !!result[1],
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
        
        ToastAndroid.show('Registration successful!', ToastAndroid.SHORT);
        navigation.navigate('HomeTabs');
      } else {
        // Handle backend errors
        let errorMsg = 'Registration failed';
        
        if (typeof result[1] === 'object' && result[1]) {
          const firstKey = Object.keys(result[1])[0];
          errorMsg = result[1][firstKey];
        } else if (result[1]) {
          errorMsg = result[1];
        }
        
        const displayMsg = typeof errorMsg === 'object' ? errorMsg[0] : errorMsg;
        console.error('Backend error:', { status: result[0], message: displayMsg });
        ToastAndroid.show(displayMsg || 'Registration failed. Please try again.', ToastAndroid.LONG);
      }
    } catch (error) {
      console.error('Google Registration Error:', error);
      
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

  const renderRadioButton = (label) => (
    <TouchableOpacity
      style={styles.radioButton}
      onPress={() => handleInputChange('gender', label.toLowerCase())}
    >
      <View style={[styles.radioCircle, formData.gender === label.toLowerCase() && styles.selectedCircle]} />
      <Text style={styles.radioText}>{label}</Text>
    </TouchableOpacity>
  );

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
        <TouchableWithoutFeedback onPress={() => Keyboard.dismiss()}>
          <ScrollView 
            contentContainerStyle={{ flexGrow: 1 }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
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
                    { scale: stepTransitionAnim },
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
                    { scale: stepTransitionAnim },
                  ],
                },
              ]} />
            </View>

            <Animated.View 
              style={[
                styles.container,
                {
                  opacity: fadeAnim,
                  transform: [
                    { translateY: slideAnim },
                    { scale: stepTransitionAnim }
                  ]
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
                  Create Account
                </Animated.Text>
                <Text style={styles.subtitleText}>
                  Step {step} of 3 - {step === 1 ? 'Basic Info' : step === 2 ? 'Personal Details' : 'Security'}
                </Text>
              </View>

              {/* Progress indicator */}
              <View style={styles.progressContainer}>
                {[1, 2, 3].map((stepNumber) => (
                  <Animated.View 
                    key={stepNumber} 
                    style={[
                      styles.progressDot,
                      step >= stepNumber && styles.progressDotActive,
                      {
                        transform: [{
                          scale: step >= stepNumber ? 1.2 : 1
                        }]
                      }
                    ]} 
                  />
                ))}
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

                {step === 1 && (
                  <>
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Username</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="person" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.username}
                          onChangeText={(text) => handleInputChange('username', text)}
                          maxLength={50}
                          placeholder="Enter your username"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                      </View>
                      {errors.username && <Animated.Text style={styles.errorText}>{errors.username}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Full Name</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="badge" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.fullName}
                          onChangeText={(text) => handleInputChange('fullName', text)}
                          maxLength={50}
                          placeholder="Enter your full name"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                      </View>
                      {errors.fullName && <Animated.Text style={styles.errorText}>{errors.fullName}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Email</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="email" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.email}
                          onChangeText={(text) => handleInputChange('email', text)}
                          maxLength={150}
                          placeholder="Enter your email"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                          keyboardType="email-address"
                        />
                      </View>
                      {errors.email && <Animated.Text style={styles.errorText}>{errors.email}</Animated.Text>}
                    </View>
                  </>
                )}

                {step === 2 && (
                  <>
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>ZIP Code</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="location-on" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.zipcode}
                          onChangeText={(text) => handleInputChange('zipcode', text)}
                          keyboardType="numeric"
                          maxLength={6}
                          placeholder="Enter ZIP code"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                      </View>
                      {errors.zipcode && <Animated.Text style={styles.errorText}>{errors.zipcode}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Date of Birth</Text>
                      <TouchableOpacity onPress={() => setDobPickerVisible(!dobPickerVisible)}>
                        <View style={styles.inputWrapper}>
                          <Icon name="calendar-today" size={20} color="#667eea" style={styles.inputIcon} />
                          <Text style={[
                            styles.modernInput, 
                            styles.dobText,
                            !formData.dob && styles.dobPlaceholder
                          ]}>
                            {formData.dob || 'Select Date of Birth'}
                          </Text>
                        </View>
                      </TouchableOpacity>
                      {errors.dob && <Animated.Text style={styles.errorText}>{errors.dob}</Animated.Text>}
                    </View>

                    {dobPickerVisible && (
                      <View style={[styles.datePickerContainer, isDarkMode && styles.datePickerContainerDark]}>
                        <DateTimePicker
                          mode="single"
                          date={date}
                          onChange={(params) => {
                            const selectedDate = new Date(params.date);
                            const currentDate = new Date();
                            if (!isNaN(selectedDate)) {
                              if (selectedDate > currentDate) {
                                setErrors({ ...errors, dob: 'Date cannot be in the future.' });
                              }
                              else {
                                handleInputChange('dob', dayjs(selectedDate).format('YYYY-MM-DD'))
                                setDobPickerVisible(false);
                              }
                            } else {
                              ToastAndroid.show('Something went wrong.', ToastAndroid.SHORT);
                            }
                          }}
                          calendarTextStyle={isDarkMode ? styles.darkCalendarText : styles.lightCalendarText}
                          selectedItemColor={isDarkMode ? '#B94EA0' : '#667eea'}
                          selectedTextStyle={isDarkMode ? styles.darkSelectedText : styles.lightSelectedText}
                          headerButtonColor={isDarkMode ? '#FFFFFF' : '#333333'}
                          headerTextStyle={isDarkMode ? styles.darkHeaderText : styles.lightHeaderText}
                          weekDaysTextStyle={isDarkMode ? styles.darkWeekDaysText : styles.lightWeekDaysText}
                          todayContainerStyle={isDarkMode ? styles.darkTodayContainer : styles.lightTodayContainer}
                          todayTextStyle={isDarkMode ? styles.darkTodayText : styles.lightTodayText}
                        />
                      </View>
                    )}

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Phone Number</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="phone" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.phonenumber}
                          onChangeText={(text) => handleInputChange('phonenumber', text)}
                          keyboardType="phone-pad"
                          maxLength={10}
                          placeholder="Enter phone number"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                      </View>
                      {errors.phonenumber && <Animated.Text style={styles.errorText}>{errors.phonenumber}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Gender</Text>
                      <View style={styles.genderContainer}>
                        {['Male', 'Female', 'Other'].map((label) => (
                          <TouchableOpacity
                            key={label}
                            style={styles.genderOption}
                            onPress={() => handleInputChange('gender', label.toLowerCase())}
                          >
                            <View style={[
                              styles.genderRadio,
                              formData.gender === label.toLowerCase() && styles.genderRadioSelected
                            ]} />
                            <Text style={styles.genderText}>{label}</Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                      {errors.gender && <Animated.Text style={styles.errorText}>{errors.gender}</Animated.Text>}
                    </View>
                  </>
                )}

                {step === 3 && (
                  <>
                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Password</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="lock" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.password}
                          onChangeText={(text) => handleInputChange('password', text)}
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
                      {errors.password && <Animated.Text style={styles.errorText}>{errors.password}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Confirm Password</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="lock" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.confirm_password}
                          onChangeText={(text) => handleInputChange('confirm_password', text)}
                          secureTextEntry={!showConfirmPassword}
                          maxLength={50}
                          placeholder="Confirm your password"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                        <TouchableOpacity 
                          onPress={() => setShowConfirmPassword(!showConfirmPassword)} 
                          style={styles.eyeIconContainer}
                        >
                          <Icon
                            name={showConfirmPassword ? 'visibility' : 'visibility-off'}
                            size={20}
                            color="#667eea"
                          />
                        </TouchableOpacity>
                      </View>
                      {errors.confirm_password && <Animated.Text style={styles.errorText}>{errors.confirm_password}</Animated.Text>}
                    </View>

                    <View style={styles.inputContainer}>
                      <Text style={styles.inputLabel}>Referral Code (Optional)</Text>
                      <View style={styles.inputWrapper}>
                        <Icon name="card-giftcard" size={20} color="#667eea" style={styles.inputIcon} />
                        <TextInput
                          style={styles.modernInput}
                          value={formData.ref_code}
                          onChangeText={(text) => handleInputChange('ref_code', text)}
                          maxLength={11}
                          placeholder="Enter referral code"
                          placeholderTextColor="rgba(0,0,0,0.5)"
                        />
                      </View>
                    </View>
                  </>
                )}

                {/* Action Buttons */}
                <View style={styles.buttonContainer}>
                  <Animated.View style={{ transform: [{ scale: buttonScale }] }}>
                    <TouchableOpacity 
                      style={styles.nextButton} 
                      onPress={handleNext}
                      activeOpacity={0.8}
                    >
                      <LinearGradient
                        colors={['#B94EA0', '#667eea']}
                        style={styles.nextButtonGradient}
                        start={{x: 0, y: 0}}
                        end={{x: 1, y: 0}}
                      >
                        <Text style={styles.nextButtonText}>
                          {step === 3 ? 'Create Account' : 'Next'}
                        </Text>
                        <Icon 
                          name={step === 3 ? 'check' : 'arrow-forward'} 
                          size={20} 
                          color="#FFFFFF" 
                          style={styles.buttonIcon} 
                        />
                      </LinearGradient>
                    </TouchableOpacity>
                  </Animated.View>

                  {step > 1 && (
                    <TouchableOpacity 
                      style={styles.backButton} 
                      onPress={handleBackStep}
                      activeOpacity={0.8}
                    >
                      <Icon name="arrow-back" size={20} color="#667eea" style={styles.backButtonIcon} />
                      <Text style={styles.backButtonText}>Back</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* Login Link and Google Sign In (only on step 1) */}
                {step === 1 && (
                  <>
                    <TouchableOpacity 
                      onPress={() => navigation.navigate('Login')} 
                      style={styles.loginLinkContainer}
                    >
                      <Text style={styles.loginLinkText}>
                        Already have an account? 
                        <Text style={styles.loginLink}> Sign In</Text>
                      </Text>
                    </TouchableOpacity>

                    {/* Divider */}
                    <View style={styles.dividerContainer}>
                      <View style={styles.dividerLine} />
                      <Text style={styles.dividerText}>OR</Text>
                      <View style={styles.dividerLine} />
                    </View>

                    {/* Google Sign Up */}
                    <TouchableOpacity 
                      style={styles.googleButton} 
                      onPress={handleGoogleRegister}
                      activeOpacity={0.9}
                    >
                      <View style={styles.googleButtonContent}>
                        <Image source={googleIcon} style={styles.googleIcon} />
                        <Text style={styles.googleButtonText}>Continue with Google</Text>
                      </View>
                    </TouchableOpacity>
                  </>
                )}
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
                  <Text style={styles.loadingText}>
                    {step === 3 ? 'Creating your account...' : 'Please wait...'}
                  </Text>
                </Animated.View>
              </View>
            </Modal>
          </ScrollView>
        </TouchableWithoutFeedback>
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
    paddingTop: 60,
    paddingBottom: 40,
  },
  headerSection: {
    alignItems: 'center',
    marginBottom: 30,
  },
  welcomeText: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#FFFFFF',
    marginBottom: 8,
    fontFamily: 'DMSans_700Bold',
    textAlign: 'center',
  },
  subtitleText: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    fontFamily: 'DMSans_400Regular',
  },
  progressContainer: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 25,
  },
  progressDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginHorizontal: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
  },
  progressDotActive: {
    backgroundColor: '#FFFFFF',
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
  dobText: {
    color: '#333',
  },
  dobPlaceholder: {
    color: 'rgba(0,0,0,0.5)',
  },
  datePickerContainer: {
    backgroundColor: 'rgba(255, 255, 255, 0.95)',
    borderRadius: 15,
    marginTop: 10,
    marginBottom: 10,
    padding: 15,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 5,
    },
    shadowOpacity: 0.2,
    shadowRadius: 15,
  },
  datePickerContainerDark: {
    backgroundColor: 'rgba(44, 44, 44, 0.95)',
  },
  // Light theme calendar styles
  lightCalendarText: {
    color: '#333333',
    fontSize: 16,
  },
  lightSelectedText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  lightHeaderText: {
    color: '#333333',
    fontSize: 18,
    fontWeight: 'bold',
  },
  lightWeekDaysText: {
    color: '#666666',
    fontSize: 14,
  },
  lightTodayContainer: {
    backgroundColor: 'rgba(102, 126, 234, 0.2)',
  },
  lightTodayText: {
    color: '#333333',
    fontWeight: 'bold',
  },
  // Dark theme calendar styles
  darkCalendarText: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  darkSelectedText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  darkHeaderText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
  },
  darkWeekDaysText: {
    color: '#CCCCCC',
    fontSize: 14,
  },
  darkTodayContainer: {
    backgroundColor: 'rgba(185, 78, 160, 0.3)',
  },
  darkTodayText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  genderContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 10,
  },
  genderOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 20,
    backgroundColor: 'rgba(102, 126, 234, 0.05)',
  },
  genderRadio: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#667eea',
    marginRight: 8,
  },
  genderRadioSelected: {
    backgroundColor: '#B94EA0',
    borderColor: '#B94EA0',
  },
  genderText: {
    fontSize: 14,
    color: '#333',
    fontFamily: 'DMSans_500Medium',
  },
  buttonContainer: {
    marginTop: 20,
  },
  nextButton: {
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
    marginBottom: 15,
  },
  nextButtonGradient: {
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nextButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  buttonIcon: {
    marginLeft: 8,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(102, 126, 234, 0.1)',
    borderRadius: 15,
    paddingVertical: 14,
    borderWidth: 2,
    borderColor: 'rgba(102, 126, 234, 0.2)',
  },
  backButtonIcon: {
    marginRight: 8,
  },
  backButtonText: {
    color: '#667eea',
    fontSize: 16,
    fontWeight: '600',
    fontFamily: 'DMSans_600SemiBold',
  },
  loginLinkContainer: {
    alignItems: 'center',
    marginTop: 25,
    marginBottom: 25,
  },
  loginLinkText: {
    fontSize: 14,
    color: '#666',
    fontFamily: 'DMSans_400Regular',
  },
  loginLink: {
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

export default Register;
