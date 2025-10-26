import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ActivityIndicator, Modal, Animated, ToastAndroid, useColorScheme } from 'react-native';
import { verifyOtp, userRegistration } from '../../actions/ApiActions';


const OTPVerify = ({ route, navigation }) => {
  const { userData } = route.params;
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const shakeAnimation = useRef(new Animated.Value(0)).current;
  const inputRefs = useRef([]);
  const colorScheme = useColorScheme();
  
  // Define theme colors
  const isDarkMode = colorScheme === 'dark';
  const colors = {
    background: isDarkMode ? '#121212' : '#f8f9fa',
    text: isDarkMode ? '#FFFFFF' : '#000000',
    description: isDarkMode ? '#B0B0B0' : '#979C93',
    inputBackground: isDarkMode ? '#2A2A2A' : '#FFFFFF',
    inputText: isDarkMode ? '#FFFFFF' : '#000000',
    inputBorder: '#B94EA0',
    loaderBackground: isDarkMode ? 'rgba(0, 0, 0, 0.8)' : 'rgba(255, 255, 255, 0.7)',
  };

  const handleOtpChange = (value, index) => {
    if (/^\d*$/.test(value)) {
      let otpCopy = [...otp];
      otpCopy[index] = value;
      setOtp(otpCopy);

      if (value && index < otp.length - 1) {
        inputRefs.current[index + 1].focus();
      } else if (!value && index > 0) {
        inputRefs.current[index - 1].focus();
      }
      if (error) setError(false);
    }
  };

  const handleKeyPress = (e, index) => {
    if (e.nativeEvent.key === 'Backspace') {
      if (otp[index] === '' && index > 0) {
        inputRefs.current[index - 1].focus();
      }
    }
  };

  const triggerShake = () => {
    Animated.sequence([
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnimation, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleVerify = async () => {
    if (otp.includes('')) {
      setError(true);
      triggerShake();
      return;
    }

    setVerifyLoading(true);
    const result = await verifyOtp({ email: userData.email, otp: otp.join(''), user_data: userData });
    let errorMsg;
    if (result[0] === 201) {
      ToastAndroid.show(result[1].message, ToastAndroid.SHORT);
      setVerifyLoading(false);
      navigation.navigate('Login');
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
    setVerifyLoading(false);
  };

  const handleResendOtp = async() => {
    setLoading(true);
    const result = await userRegistration(userData);
    let errorMsg;
    if (result[0] === 200) {
      ToastAndroid.show('An OTP has been sent to your email.', ToastAndroid.SHORT);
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

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={styles.otpText}>OTP</Text>
      <Text style={[styles.description, { color: colors.description }]}>A 6 digit code has been sent to your email</Text>
      
      <Animated.View style={[styles.otpInputContainer, { transform: [{ translateX: shakeAnimation }] }]}>
        {otp.map((digit, index) => (
          <TextInput
            key={index}
            style={[
              styles.otpBox, 
              { 
                backgroundColor: colors.inputBackground,
                color: colors.inputText,
                borderColor: error && digit === '' ? 'red' : colors.inputBorder
              }
            ]}
            keyboardType="numeric"
            maxLength={1}
            value={digit}
            onChangeText={(value) => handleOtpChange(value, index)}
            onKeyPress={(e) => handleKeyPress(e, index)}
            ref={(ref) => inputRefs.current[index] = ref}
            placeholderTextColor={isDarkMode ? '#666666' : '#999999'}
          />
        ))}
      </Animated.View>
      
      <TouchableOpacity style={styles.verifyButton} onPress={handleVerify}>
        <Text style={styles.verifyButtonText}>Verify</Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={handleResendOtp}>
        <Text style={styles.linkText}>
          <Text style={[styles.linkBlackText, { color: colors.text }]}>Didn't Receive Any code? </Text>
          <Text style={styles.linkPrimaryText}>Resend</Text>
        </Text>
      </TouchableOpacity>

      <Modal transparent={true} animationType="fade" visible={verifyLoading || loading}>
        <View style={[styles.loaderContainer, { backgroundColor: colors.loaderBackground }]}>
          <ActivityIndicator size="large" color={'#B94EA0'} />
          {!loading && <Text style={styles.loadingText}>Verifying...</Text>}
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  otpText: {
    fontSize: 24,
    marginBottom: 20,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
    textAlign: 'center',
  },
  description: {
    fontSize: 20,
    marginBottom: 20,
    textAlign: 'center',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  otpInputContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  otpBox: {
    width: 50,
    height: 50,
    borderRadius: 10,
    borderWidth: 1,
    textAlign: 'center',
    fontSize: 20,
    marginLeft: 7,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  resendText: {
    color: '#007bff',
    fontSize: 14,
    marginBottom: 40,
  },
  verifyButton: {
    width: '80%',
    alignSelf: 'center',
    backgroundColor: '#B94EA0',
    borderRadius: 10,
    paddingVertical: 10,
    marginTop: 15,
  },
  verifyButtonText: {
    color: '#FFFFFF',
    textAlign: 'center',
    fontSize: 22,
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  linkText: {
    marginTop: 15,
    textAlign: 'center',
    fontFamily: 'DMSans_500Medium',
    fontSize: 15,
    color: '#B94EA0',
    fontWeight: 'bold',
  },
  linkBlackText: {
    // Color will be set dynamically
  },
  linkPrimaryText: {
    color: '#B94EA0',
  },
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18,
    color: '#B94EA0',
  },
});

export default OTPVerify;
