import React, { useState, useEffect, useRef, useCallback } from 'react';
import { StyleSheet, View, Text, TextInput, TouchableOpacity, ActivityIndicator, Animated, Modal, StatusBar, ScrollView, Platform } from 'react-native';
import GlobalFont from 'react-native-global-font';
import { contactUs } from '../../actions/ApiActions';
import { useFocusEffect } from '@react-navigation/native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';


const Contact = ({ navigation }) => {
  const [formData, setFormData] = useState({
    full_name: '',
    email: '',
    phone_number: '',
    message: '',
  });
  const [fontsLoaded, setFontsLoaded] = useState(false);
  const [errors, setErrors] = useState({});
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [isErrorVisible, setIsErrorVisible] = useState(false);
  const errorAnimation = useRef(new Animated.Value(-100)).current;
  const [loading, setLoading] = useState(false);
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const phoneRegex = /^[0-9]{10}$/;

  useFocusEffect(
    useCallback(() => {
      return () => {
        setFormData({
          full_name: '',
          email: '',
          phone_number: '',
          message: '',
        });
        setErrorMessage('');
        setSuccessMessage('');
        setIsErrorVisible(false);
        setErrors({});
        setLoading(false);
      };
    }, [])
  );

  useEffect(() => {
    async function loadFonts() {
      GlobalFont.applyGlobal('DMSans_400Regular');
      setFontsLoaded(true);
    }
    loadFonts();
  }, []);

  if (!fontsLoaded) {
    return <ActivityIndicator size="large" color={'#B94EA0'} style={{ flex: 1, justifyContent: 'center' }} />;
  }

  const handleInputChange = (name, value) => {
    setFormData({ ...formData, [name]: value });
    setErrors({ ...errors, [name]: '' });
  };

  const validateStep = () => {
    const newErrors = {};
    if (!formData.full_name) {
      newErrors.full_name = 'Name is required.';
    }
    else if(formData.full_name.length < 3){
      newErrors.full_name = 'Name must be at least 3 characters long.';
    }
    if (!formData.phone_number) {
      newErrors.phone_number = 'Phone number is required.';
    }
    else if (!phoneRegex.test(formData.phone_number)) {
      newErrors.phone_number = 'Please enter a valid 10-digit phone number.';
    }
    if (!formData.email) {
      newErrors.email = 'Email is required.';
    }
    else if (!emailRegex.test(formData.email)) {
      newErrors.email = 'Please enter a valid email address.';
    }
    if (!formData.message) {
      newErrors.message = 'Message is required.';
    }
    else if (formData.message.length < 50) {
      newErrors.message = 'Message must be at least 50 characters long.';
    }
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async() => {
    if (!validateStep()){
      return;
    }
    setLoading(true);
    const result = await contactUs(navigation, formData);
    let errorMsg;
    let successMsg = false;
    if (!result){
      errorMsg = 'Something went wrong.';
      setErrorMessage(errorMsg);
      setIsErrorVisible(true);
    }
    else if (result[0] === 201) {
      successMsg = true;
      setSuccessMessage('Contact information submitted successfully!');
      setIsErrorVisible(true);
    }
    else {
      if (typeof (result[1]) === 'object') {
        const firstKey = Object.keys(result[1])[0];
        errorMsg = result[1][firstKey];
      }
      else {
        errorMsg = result[1];
      }
      setErrorMessage(errorMsg);
      setIsErrorVisible(true);
    }
    if (errorMsg || successMsg) {
      Animated.timing(errorAnimation, {
        toValue: 0,
        duration: 500,
        useNativeDriver: true,
      }).start();

      setTimeout(() => {
        Animated.timing(errorAnimation, {
          toValue: -100,
          duration: 500,
          useNativeDriver: true,
        }).start(() =>{ setIsErrorVisible(false); setErrorMessage(''); setSuccessMessage('')});
        if (successMsg){
          navigation.navigate('HomeTabs');
        }
      }, 2000);
    }
    if (!successMsg){
      setLoading(false);
    }
  };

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
            <Text style={styles.headerTitle}>Contact Us</Text>
            <Text style={styles.headerSubtitle}>We're here to help</Text>
          </View>
          
          <View style={styles.headerRight}>
            <Icon name="support-agent" size={24} color="rgba(255,255,255,0.8)" />
          </View>
        </View>
      </LinearGradient>

      {/* Floating Error/Success Message */}
      {isErrorVisible && (
        <Animated.View style={[styles.apiErrorContainer, { 
          transform: [{ translateY: errorAnimation }], 
        }]}>
          <LinearGradient
            colors={successMessage ? ['#10b981', '#059669'] : ['#ef4444', '#dc2626']}
            style={styles.apiErrorGradient}
          >
            <Icon 
              name={successMessage ? 'check-circle' : 'error'} 
              size={20} 
              color="white" 
              style={styles.apiErrorIcon}
            />
            <Text style={styles.apiErrorText}>{errorMessage || successMessage}</Text>
          </LinearGradient>
        </Animated.View>
      )}

      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Section */}
        <View style={styles.heroSection}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
            style={styles.heroCard}
          >
            <Icon name="chat" size={48} color="#B94EA0" style={styles.heroIcon} />
            <Text style={styles.title}>Reach out to us</Text>
            <Text style={styles.subtitle}>
              Feel free to contact us and we will get back to you as soon as we can.
            </Text>
          </LinearGradient>
        </View>

        {/* Contact Form */}
        <View style={styles.formContainer}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
            style={styles.formCard}
          >
            {/* Name Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Name</Text>
              <View style={styles.inputWrapper}>
                <Icon name="person" size={20} color="#B94EA0" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={formData.full_name}
                  onChangeText={(text) => handleInputChange('full_name', text)}
                  placeholder="Enter your name"
                  maxLength={50}
                />
              </View>
              {errors.full_name && <Text style={styles.errorText}>{errors.full_name}</Text>}
            </View>

            {/* Phone Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Phone Number</Text>
              <View style={styles.inputWrapper}>
                <Icon name="phone" size={20} color="#B94EA0" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={formData.phone_number}
                  onChangeText={(text) => handleInputChange('phone_number', text)}
                  placeholder="Enter your phone number"
                  keyboardType="numeric"
                  maxLength={10}
                />
              </View>
              {errors.phone_number && <Text style={styles.errorText}>{errors.phone_number}</Text>}
            </View>

            {/* Email Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Email</Text>
              <View style={styles.inputWrapper}>
                <Icon name="email" size={20} color="#B94EA0" style={styles.inputIcon} />
                <TextInput
                  style={styles.input}
                  value={formData.email}
                  onChangeText={(text) => handleInputChange('email', text)}
                  placeholder="Enter your email"
                  keyboardType="email-address"
                  maxLength={100}
                />
              </View>
              {errors.email && <Text style={styles.errorText}>{errors.email}</Text>}
            </View>

            {/* Message Field */}
            <View style={styles.inputContainer}>
              <Text style={styles.label}>Message</Text>
              <View style={styles.messageWrapper}>
                <Icon name="message" size={20} color="#B94EA0" style={styles.messageIcon} />
                <TextInput
                  style={styles.messageInput}
                  value={formData.message}
                  onChangeText={(text) => handleInputChange('message', text)}
                  placeholder="Your message (minimum 50 characters)"
                  multiline
                  numberOfLines={4}
                  maxLength={500}
                  textAlignVertical="top"
                />
              </View>
              {errors.message && <Text style={styles.errorText}>{errors.message}</Text>}
            </View>

            {/* Submit Button */}
            <TouchableOpacity 
              style={styles.buttonContainer} 
              onPress={handleSubmit}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#B94EA0', '#764ba2']}
                style={styles.button}
              >
                <Icon name="send" size={20} color="white" style={styles.buttonIcon} />
                <Text style={styles.buttonText}>Submit</Text>
              </LinearGradient>
            </TouchableOpacity>
          </LinearGradient>
        </View>

        {/* HimStar About Section */}
        <View style={styles.aboutSection}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.08)', 'rgba(118, 75, 162, 0.08)']}
            style={styles.aboutCard}
          >
            <View style={styles.aboutHeader}>
              <Icon name="info" size={24} color="#B94EA0" />
              <Text style={styles.aboutTitle}>What is HimStar</Text>
            </View>
            
            <Text style={styles.aboutDescription}>
              HimStar provides a digital platform for talented people of Himachal Pradesh — auditions, competitions, and professional guidance. Winners receive cash prizes, opportunities, and industry connections.
            </Text>
            
            <View style={styles.aboutPoints}>
              <View style={styles.aboutPoint}>
                <Icon name="target" size={16} color="#B94EA0" />
                <Text style={styles.aboutPointText}>Mission: Empowering local talent</Text>
              </View>
              <View style={styles.aboutPoint}>
                <Icon name="visibility" size={16} color="#B94EA0" />
                <Text style={styles.aboutPointText}>Vision: Digital stage for artists</Text>
              </View>
              <View style={styles.aboutPoint}>
                <Icon name="school" size={16} color="#B94EA0" />
                <Text style={styles.aboutPointText}>Training & Professional Guidance</Text>
              </View>
              <View style={styles.aboutPoint}>
                <Icon name="campaign" size={16} color="#B94EA0" />
                <Text style={styles.aboutPointText}>Industry Exposure & Recognition</Text>
              </View>
              <View style={styles.aboutPoint}>
                <Icon name="emoji-events" size={16} color="#B94EA0" />
                <Text style={styles.aboutPointText}>Cash Prizes & Rewards</Text>
              </View>
            </View>
            
            <View style={styles.foundersSection}>
              <Text style={styles.foundersTitle}>Leadership Team</Text>
              <View style={styles.founderItem}>
                <Icon name="person" size={18} color="#B94EA0" />
                <Text style={styles.founderText}>Founder & CEO: Rohit Jamta</Text>
              </View>
              <View style={styles.founderItem}>
                <Icon name="business" size={18} color="#B94EA0" />
                <Text style={styles.founderText}>Managing Director: Mehak Mohaik</Text>
              </View>
            </View>
            
            <View style={styles.categoriesSection}>
              <Text style={styles.categoriesTitle}>Competition Categories</Text>
              <View style={styles.categoriesGrid}>
                {[
                  'Singing', 'Dancing', 'Acting', 'Comedy', 'Painting', 
                  'Rap', 'Instrumental', 'Speech', 'Traditional Arts', 
                  'Composition', 'Digital Stage'
                ].map((category, index) => (
                  <View key={index} style={styles.categoryTag}>
                    <Text style={styles.categoryText}>{category}</Text>
                  </View>
                ))}
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Contact Information */}
        <View style={styles.contactInfoSection}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.05)', 'rgba(118, 75, 162, 0.05)']}
            style={styles.contactInfoCard}
          >
            <Text style={styles.addressTitle}>For More Info:</Text>
            
            <View style={styles.infoItem}>
              <Icon name="location-on" size={20} color="#B94EA0" />
              <Text style={styles.addressDetails}>
                Flat 12, The Grand Plaza, 123 High St, London, UK, WC1 56789
              </Text>
            </View>

            <View style={styles.contactRow}>
              <View style={styles.contactColumn}>
                <View style={styles.infoItem}>
                  <Icon name="phone" size={20} color="#B94EA0" />
                  <View>
                    <Text style={styles.infoLabel}>Manager Phones:</Text>
                    <Text style={styles.infoValue}>+44 20 123 4568</Text>
                  </View>
                </View>
              </View>
              
              <View style={styles.contactColumn}>
                <View style={styles.infoItem}>
                  <Icon name="email" size={20} color="#B94EA0" />
                  <View>
                    <Text style={styles.infoLabel}>Emails:</Text>
                    <Text style={styles.infoValue}>events@fiddle.co</Text>
                    <Text style={styles.infoValue}>manager@fiddle.co</Text>
                  </View>
                </View>
              </View>
            </View>
          </LinearGradient>
        </View>
      </ScrollView>

      {/* Loading Modal */}
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loaderContainer}>
          <LinearGradient
            colors={['rgba(185, 78, 160, 0.1)', 'rgba(118, 75, 162, 0.1)']}
            style={styles.loaderCard}
          >
            <ActivityIndicator size="large" color="#B94EA0" />
            <Text style={styles.loadingText}>Submitting your message...</Text>
          </LinearGradient>
        </View>
      </Modal>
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
  
  // Floating Error/Success Message
  apiErrorContainer: {
    position: 'absolute',
    top: 0,
    left: 16,
    right: 16,
    zIndex: 1000,
    borderRadius: 12,
  },
  apiErrorGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
  },
  apiErrorIcon: {
    marginRight: 10,
  },
  apiErrorText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
    flex: 1,
  },
  
  // Scroll View
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 30,
  },
  
  // Hero Section
  heroSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  heroCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
  },
  heroIcon: {
    opacity: 0.8,
    marginBottom: 15,
  },
  title: {
    fontSize: 26,
    marginBottom: 12,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    fontFamily: 'DMSans_400Regular',
    textAlign: 'center',
    lineHeight: 24,
  },
  
  // Form Container
  formContainer: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  formCard: {
    padding: 24,
    borderRadius: 20,
  },
  
  // Input Styles
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    marginBottom: 8,
    color: '#374151',
    fontFamily: 'DMSans_500Medium',
    fontWeight: '600',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#fff',
    paddingHorizontal: 12,
  },
  inputIcon: {
    marginRight: 12,
    opacity: 0.7,
  },
  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
    color: '#374151',
    fontFamily: 'DMSans_400Regular',
  },
  messageWrapper: {
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 12,
    backgroundColor: '#fff',
    padding: 12,
  },
  messageIcon: {
    marginRight: 12,
    marginTop: 2,
    opacity: 0.7,
  },
  messageInput: {
    flex: 1,
    minHeight: 100,
    fontSize: 16,
    color: '#374151',
    fontFamily: 'DMSans_400Regular',
    textAlignVertical: 'top',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 14,
    marginTop: 6,
    fontFamily: 'DMSans_400Regular',
  },
  
  // Button Styles
  buttonContainer: {
    marginTop: 10,
  },
  button: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 16,
    borderRadius: 12,
  },
  buttonIcon: {
    marginRight: 8,
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
    fontFamily: 'DMSans_700Bold',
  },
  
  // Contact Info Section
  contactInfoSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  contactInfoCard: {
    padding: 24,
    borderRadius: 20,
  },
  addressTitle: {
    fontSize: 20,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 12,
  },
  addressDetails: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'DMSans_400Regular',
    lineHeight: 20,
    flex: 1,
  },
  contactRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
  },
  contactColumn: {
    flex: 1,
    paddingHorizontal: 8,
  },
  infoLabel: {
    fontSize: 14,
    color: '#B94EA0',
    fontFamily: 'DMSans_500Medium',
    fontWeight: '600',
    marginBottom: 4,
  },
  infoValue: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'DMSans_400Regular',
    lineHeight: 18,
  },
  
  // About Section Styles
  aboutSection: {
    paddingHorizontal: 16,
    paddingTop: 20,
  },
  aboutCard: {
    padding: 24,
    borderRadius: 20,
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12,
  },
  aboutTitle: {
    fontSize: 20,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_700Bold',
  },
  aboutDescription: {
    fontSize: 15,
    color: '#374151',
    fontFamily: 'DMSans_400Regular',
    lineHeight: 22,
    marginBottom: 20,
  },
  aboutPoints: {
    marginBottom: 20,
  },
  aboutPoint: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  aboutPointText: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'DMSans_400Regular',
    flex: 1,
  },
  foundersSection: {
    marginBottom: 20,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(185, 78, 160, 0.2)',
  },
  foundersTitle: {
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_600SemiBold',
    marginBottom: 12,
  },
  founderItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
    gap: 10,
  },
  founderText: {
    fontSize: 14,
    color: '#374151',
    fontFamily: 'DMSans_500Medium',
  },
  categoriesSection: {
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: 'rgba(185, 78, 160, 0.2)',
  },
  categoriesTitle: {
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: 'bold',
    fontFamily: 'DMSans_600SemiBold',
    marginBottom: 12,
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryTag: {
    backgroundColor: 'rgba(185, 78, 160, 0.1)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(185, 78, 160, 0.3)',
  },
  categoryText: {
    fontSize: 12,
    color: '#B94EA0',
    fontFamily: 'DMSans_500Medium',
    fontWeight: '500',
  },
  
  // Loading Modal
  loaderContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 20,
  },
  loaderCard: {
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 15,
    fontSize: 16,
    color: '#B94EA0',
    fontWeight: '500',
    fontFamily: 'DMSans_500Medium',
  },
});

export default Contact;
