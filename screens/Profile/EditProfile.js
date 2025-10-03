import React, { useEffect, useState, useContext, useRef } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    ScrollView,
    Image,
    ToastAndroid,
    ActivityIndicator,
    Modal,
    Animated,
    Platform,
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';
import DateTimePicker from '@react-native-community/datetimepicker';
import LinearGradient from 'react-native-linear-gradient';
import { BASE_URL } from '../../actions/APIs';
import { updateProfile } from '../../actions/ApiActions';
import {launchImageLibrary} from 'react-native-image-picker';
import { MainContext } from '../../others/MyContext';
import AsyncStorage from '@react-native-async-storage/async-storage';
import LoadingAnimation from './LoadingAnimation';

const EditProfile = ({ navigation, route }) => {
    const {profileData} = route.params;
    const [myProfile, setMyProfile] = useState(profileData);
    const [showDatePicker, setShowDatePicker] = useState(false);
    const [loading, setLoading] = useState(false);
    const { setProfileReload } = useContext(MainContext);
    
    // Animation variables
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const buttonScale = useRef(new Animated.Value(1)).current;
    
    useEffect(() => {
        // Entrance animation
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                useNativeDriver: true,
            }),
            Animated.spring(scaleAnim, {
                toValue: 1,
                tension: 50,
                friction: 7,
                useNativeDriver: true,
            }),
            Animated.timing(slideAnim, {
                toValue: 0,
                duration: 600,
                useNativeDriver: true,
            }),
        ]).start();
    }, []);
    
    useEffect(()=>{
        console.log('=== PROFILE DATA DEBUG ===');
        console.log('Received profileData:', profileData);
        console.log('Profile image path:', profileData?.profile_image);
        console.log('Cover image path:', profileData?.cover_image);
        console.log('myProfile state:', myProfile);
        console.log('=== END PROFILE DATA DEBUG ===');
        
        if (!profileData){
            ToastAndroid.show('Somthing went wrong.', ToastAndroid.SHORT);
            navigation.goBack();
        };
    }, []);

    const handleProfileChange = (field, value) => {
        setMyProfile((prevProfile) => ({ ...prevProfile, [field]: value }));
    };

    const handleDateChange = (event, selectedDate) => {
        setShowDatePicker(false);
        if (selectedDate) {
            handleProfileChange('dob', selectedDate.toISOString().split('T')[0]);
        }
    };

    const handleImageEdit = async (type) => {
        const options = {
            mediaType: 'photo',
            maxWidth: 800,
            maxHeight: 800,
            quality: 0.8,
        };
        launchImageLibrary(options, (response) => {
            if (response.didCancel) {
                console.log('User cancelled image picker');
            } else if (response.errorCode) {
                console.log('Image Picker Error: ', response.errorMessage);
            } else {
                const uri = response.assets[0].uri;
                if (type === 'profile') {
                    setMyProfile({...myProfile, profile_image: uri});
                } else if (type === 'cover') {
                    setMyProfile({...myProfile, cover_image: uri});
                }
            }
        });
    };

    const handleGenderChange = (gender) => {
        handleProfileChange('gender', gender.toLowerCase());
    };

    // Helper function to construct proper image URLs
    const getImageUrl = (imagePath) => {
        console.log('=== IMAGE URL CONSTRUCTION DEBUG ===');
        console.log('Input imagePath:', imagePath);
        console.log('BASE_URL:', BASE_URL);
        
        if (!imagePath) {
            console.log('No image path provided, returning null');
            return null;
        }
        
        let constructedUrl = '';
        
        // If it's a local file from image picker, use as is
        if (imagePath.includes('file:///') || imagePath.includes('content://')) {
            constructedUrl = imagePath;
            console.log('Local file detected, using as is:', constructedUrl);
            return constructedUrl;
        }
        
        // If it's already a complete URL, use as is
        if (imagePath.startsWith('http')) {
            constructedUrl = imagePath;
            console.log('Complete URL detected, using as is:', constructedUrl);
            return constructedUrl;
        }
        
        // If it contains media path or starts with media, construct properly
        if (imagePath.includes('media') || imagePath.startsWith('/media')) {
            constructedUrl = BASE_URL + (imagePath.startsWith('/') ? imagePath.slice(1) : imagePath);
            console.log('Media path detected, constructed URL:', constructedUrl);
            return constructedUrl;
        }
        
        // Default case: prepend BASE_URL and media path
        constructedUrl = BASE_URL + 'media/' + imagePath;
        console.log('Default case, constructed URL:', constructedUrl);
        console.log('=== END IMAGE URL DEBUG ===');
        
        return constructedUrl;
    };

    const saveProfile = async () => {
        setLoading(true);
    
        try {
            const formData = new FormData();

            formData.append('phonenumber', myProfile.phonenumber);
            formData.append('first_name', myProfile.first_name);
            formData.append('last_name', myProfile.last_name);
            formData.append('zipcode', myProfile.zipcode);
            formData.append('gender', myProfile.gender);
            formData.append('dob', myProfile.dob);

            if (myProfile.profile_image && myProfile.profile_image.includes('file:///')) {
                formData.append('profile_image', {
                    uri: myProfile.profile_image,
                    name: 'profile.jpg',
                    type: 'image/jpeg',
                });
            }
            if (myProfile.cover_image && myProfile.cover_image.includes('file:///')) {
                formData.append('cover_image', {
                    uri: myProfile.cover_image,
                    name: 'cover.jpg',
                    type: 'image/jpeg',
                });
            }

            const result = await updateProfile(navigation, formData);
    
            if (result[0] === 200) {
                await AsyncStorage.setItem('AuthPhone', result[1].phonenumber);
                ToastAndroid.show('Profile updated successfully!', ToastAndroid.SHORT);
                setProfileReload(true);
                navigation.navigate('Profile');
            } else {
                console.log('Error updating profile:', result);
                ToastAndroid.show('Failed to update profile. Please try again.', ToastAndroid.SHORT);
            }
        } catch (error) {
            console.log('Error in saveProfile:', error);
            ToastAndroid.show('An error occurred. Please try again.', ToastAndroid.SHORT);
        } finally {
            console.log('Loading stopped');
            setLoading(false);
        }
    };

    const renderRadioButton = (label) => (
        <TouchableOpacity
            style={styles.radioButton}
            onPress={() => handleGenderChange(label)}
        >
            <View style={[styles.radioCircle, myProfile.gender === label.toLowerCase() && styles.selectedCircle]} />
            <Text style={styles.radioText}>{label}</Text>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            {/* Enhanced Header with Gradient */}
            <LinearGradient
                colors={['#B94EA0', '#764ba2']}
                style={styles.header}
                start={{x: 0, y: 0}}
                end={{x: 1, y: 1}}
            >
                <Animated.View style={[
                    styles.headerContent,
                    {
                        opacity: fadeAnim,
                        transform: [{ translateY: slideAnim }]
                    }
                ]}>
                    <TouchableOpacity 
                        onPress={() => navigation.goBack()} 
                        style={styles.backButton}
                        activeOpacity={0.8}
                    >
                        <View style={styles.backButtonCircle}>
                            <Icon name="arrow-back" size={24} color="#B94EA0" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.title}>Edit Profile</Text>
                    <View style={styles.headerSpacer} />
                </Animated.View>
            </LinearGradient>

            <ScrollView 
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}
                bounces={true}
            >
                {/* Enhanced Cover Image Section */}
                <Animated.View style={[
                    styles.coverImageContainer,
                    {
                        opacity: fadeAnim,
                        transform: [{ scale: scaleAnim }]
                    }
                ]}>
                    <View style={styles.coverImageWrapper}>
                        <Image
                            source={(() => {
                                const imageUrl = myProfile.cover_image ? getImageUrl(myProfile.cover_image) : null;
                                console.log('Cover image final URL:', imageUrl);
                                return imageUrl ? { uri: imageUrl } : require('./../../assets/images/new-logo.jpg');
                            })()
                            }
                            style={styles.coverImage}
                            onError={(error) => {
                                console.log('❌ Cover image FAILED to load:');
                                console.log('- URL:', getImageUrl(myProfile.cover_image));
                                console.log('- Error:', error.nativeEvent.error);
                                console.log('- myProfile.cover_image:', myProfile.cover_image);
                            }}
                            onLoad={() => {
                                console.log('✅ Cover image loaded successfully:', getImageUrl(myProfile.cover_image));
                            }}
                        />
                        <LinearGradient
                            colors={['transparent', 'rgba(0,0,0,0.3)']}
                            style={styles.coverGradient}
                        />
                        <TouchableOpacity
                            style={styles.coverEditButton}
                            onPress={() => handleImageEdit('cover')}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={['#B94EA0', '#764ba2']}
                                style={styles.editButtonGradient}
                            >
                                <Icon name="camera" size={20} color="#fff" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* Enhanced Profile Image Section */}
                <Animated.View style={[
                    styles.profileImageContainer,
                    {
                        opacity: fadeAnim,
                        transform: [{ scale: scaleAnim }]
                    }
                ]}>
                    <View style={styles.profileImageWrapper}>
                        <Image
                            source={(() => {
                                const imageUrl = myProfile.profile_image ? getImageUrl(myProfile.profile_image) : null;
                                console.log('Profile image final URL:', imageUrl);
                                return imageUrl ? { uri: imageUrl } : require('./../../assets/images/dp.png');
                            })()
                            }
                            style={styles.profileImage}
                            onError={(error) => {
                                console.log('❌ Profile image FAILED to load:');
                                console.log('- URL:', getImageUrl(myProfile.profile_image));
                                console.log('- Error:', error.nativeEvent.error);
                                console.log('- myProfile.profile_image:', myProfile.profile_image);
                            }}
                            onLoad={() => {
                                console.log('✅ Profile image loaded successfully:', getImageUrl(myProfile.profile_image));
                            }}
                        />
                        <View style={styles.profileImageBorder} />
                        <TouchableOpacity
                            style={styles.profileEditButton}
                            onPress={() => handleImageEdit('profile')}
                            activeOpacity={0.8}
                        >
                            <LinearGradient
                                colors={['#f093fb', '#f5576c']}
                                style={styles.editButtonGradient}
                            >
                                <Icon name="camera" size={18} color="#fff" />
                            </LinearGradient>
                        </TouchableOpacity>
                    </View>
                </Animated.View>

                {/* Enhanced Form Fields */}
                <FormGroup index={0}>
                    <Text style={styles.label}>First Name</Text>
                    <View style={styles.inputContainer}>
                        <Icon name="person" size={20} color="#B94EA0" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            value={myProfile.first_name}
                            onChangeText={(value) => handleProfileChange('first_name', value)}
                            placeholder="Enter first name"
                            placeholderTextColor="#999"
                        />
                    </View>
                </FormGroup>

                <FormGroup index={1}>
                    <Text style={styles.label}>Last Name</Text>
                    <View style={styles.inputContainer}>
                        <Icon name="person" size={20} color="#B94EA0" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            value={myProfile.last_name}
                            onChangeText={(value) => handleProfileChange('last_name', value)}
                            placeholder="Enter last name"
                            placeholderTextColor="#999"
                        />
                    </View>
                </FormGroup>

                <FormGroup index={2}>
                    <Text style={styles.label}>Date of Birth</Text>
                    <TouchableOpacity onPress={() => setShowDatePicker(true)} activeOpacity={0.8}>
                        <View style={styles.inputContainer}>
                            <Icon name="today" size={20} color="#B94EA0" style={styles.inputIcon} />
                            <Text style={[styles.input, styles.dateInput]}>
                                {myProfile.dob || 'Select Date'}
                            </Text>
                            <Icon name="keyboard-arrow-down" size={20} color="#999" style={styles.chevronIcon} />
                        </View>
                    </TouchableOpacity>
                    {showDatePicker && (
                        <DateTimePicker
                            value={myProfile.dob ? new Date(myProfile.dob) : new Date()}
                            mode="date"
                            display="default"
                            onChange={handleDateChange}
                        />
                    )}
                </FormGroup>

                <FormGroup index={3}>
                    <Text style={styles.label}>Gender</Text>
                    <View style={styles.genderContainer}>
                        {['Male', 'Female', 'Other'].map((gender, index) => renderRadioButton(gender, index))}
                    </View>
                </FormGroup>

                <FormGroup index={4}>
                    <Text style={styles.label}>Zipcode</Text>
                    <View style={styles.inputContainer}>
                        <Icon name="location-on" size={20} color="#B94EA0" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            value={myProfile.zipcode}
                            onChangeText={(value) => handleProfileChange('zipcode', value)}
                            placeholder="Enter zipcode"
                            placeholderTextColor="#999"
                            keyboardType="numeric"
                        />
                    </View>
                </FormGroup>

                <FormGroup index={5}>
                    <Text style={styles.label}>Phone Number</Text>
                    <View style={styles.inputContainer}>
                        <Icon name="phone" size={20} color="#B94EA0" style={styles.inputIcon} />
                        <TextInput
                            style={styles.input}
                            value={myProfile.phonenumber}
                            onChangeText={(value) => handleProfileChange('phonenumber', value)}
                            placeholder="Enter phone number"
                            placeholderTextColor="#999"
                            keyboardType="phone-pad"
                        />
                    </View>
                </FormGroup>

                {/* Enhanced Save Button */}
                <Animated.View style={{
                    transform: [{ scale: buttonScale }],
                    marginTop: 30,
                    marginBottom: 20
                }}>
                    <TouchableOpacity 
                        style={styles.saveButtonContainer} 
                        onPress={saveProfile}
                        activeOpacity={0.9}
                        disabled={loading}
                    >
                        <LinearGradient
                            colors={loading ? ['#ccc', '#999'] : ['#B94EA0', '#764ba2']}
                            style={styles.saveButton}
                            start={{x: 0, y: 0}}
                            end={{x: 1, y: 1}}
                        >
                            {loading ? (
                                <ActivityIndicator size="small" color="#fff" />
                            ) : (
                                <>
                                    <Icon name="check-circle" size={24} color="#fff" style={styles.saveButtonIcon} />
                                    <Text style={styles.saveButtonText}>Save Profile</Text>
                                </>
                            )}
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>
            </ScrollView>

            {/* Enhanced Loading Modal */}
            <Modal transparent={true} animationType="fade" visible={loading}>
                <View style={styles.loaderContainer}>
                    <LoadingAnimation size={80} colors={['#B94EA0', '#764ba2', '#f093fb']} />
                    <Text style={styles.loadingText}>Updating your profile...</Text>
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
    header: {
        // paddingTop: Platform.OS === 'ios' ? 50 : 30,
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
        justifyContent: 'center',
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
    scrollContainer: {
        paddingHorizontal: 20,
        paddingBottom: 30,
    },
    
    // Enhanced Image Sections
    coverImageContainer: {
        marginTop: 20,
        marginBottom: 60,
        borderRadius: 20,
        overflow: 'hidden',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    coverImageWrapper: {
        position: 'relative',
        height: 200,
    },
    coverImage: {
        width: '100%',
        height: 200,
        borderRadius: 20,
    },
    coverGradient: {
        position: 'absolute',
        bottom: 0,
        width: '100%',
        height: '50%',
        borderBottomLeftRadius: 20,
        borderBottomRightRadius: 20,
    },
    coverEditButton: {
        position: 'absolute',
        bottom: 15,
        right: 15,
        borderRadius: 25,
        elevation: 8,
        shadowColor: '#B94EA0',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
    },
    editButtonGradient: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
    },
    
    profileImageContainer: {
        alignItems: 'center',
        marginTop: -80,
        marginBottom: 30,
        zIndex: 2,
    },
    profileImageWrapper: {
        position: 'relative',
    },
    profileImage: {
        width: 140,
        height: 140,
        borderRadius: 70,
        borderWidth: 6,
        borderColor: '#fff',
        backgroundColor: '#f0f0f0',
    },
    profileImageBorder: {
        position: 'absolute',
        width: 150,
        height: 150,
        borderRadius: 75,
        borderWidth: 3,
        borderColor: '#B94EA0',
        top: -5,
        left: -5,
        opacity: 0.4,
    },
    profileEditButton: {
        position: 'absolute',
        bottom: 5,
        right: 5,
        borderRadius: 20,
        elevation: 8,
        shadowColor: '#f093fb',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.4,
        shadowRadius: 8,
    },
    
    // Enhanced Form Elements
    formGroup: {
        marginBottom: 25,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2c3e50',
        marginBottom: 8,
        marginLeft: 5,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#fff',
        borderRadius: 15,
        paddingHorizontal: 15,
        paddingVertical: 5,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        height: 50,
        fontSize: 16,
        color: '#2c3e50',
        fontWeight: '500',
    },
    dateInput: {
        textAlignVertical: 'center',
        paddingVertical: 15,
    },
    chevronIcon: {
        marginLeft: 10,
    },
    
    // Enhanced Gender Selection
    genderContainer: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        elevation: 4,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
        borderWidth: 1,
        borderColor: '#f0f0f0',
    },
    radioButton: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingVertical: 12,
        paddingHorizontal: 5,
    },
    radioCircle: {
        width: 24,
        height: 24,
        borderRadius: 12,
        borderWidth: 2,
        borderColor: '#ddd',
        marginRight: 15,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    selectedCircle: {
        borderColor: '#B94EA0',
        backgroundColor: '#fff',
    },
    radioInner: {
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#B94EA0',
    },
    radioText: {
        fontSize: 16,
        color: '#666',
        fontWeight: '500',
    },
    selectedRadioText: {
        color: '#B94EA0',
        fontWeight: '600',
    },
    
    // Enhanced Save Button
    saveButtonContainer: {
        borderRadius: 25,
        elevation: 10,
        shadowColor: '#B94EA0',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
    },
    saveButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 18,
        paddingHorizontal: 40,
        borderRadius: 25,
    },
    saveButtonIcon: {
        marginRight: 10,
    },
    saveButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
        textShadowColor: 'rgba(0, 0, 0, 0.3)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    
    // Enhanced Loading
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(248, 249, 250, 0.95)',
    },
    loadingText: {
        marginTop: 20,
        fontSize: 16,
        color: '#B94EA0',
        fontWeight: '600',
        textAlign: 'center',
    },
    
    // Legacy styles (keeping for backward compatibility)
    imageContainer: {
        position: 'relative',
        marginBottom: 20,
    },
    editIcon: {
        position: 'absolute',
        backgroundColor: '#B94EA0',
        padding: 10,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 5,
    },
    coverEditIcon: {
        right: 100,
        bottom: 10,
    },
    profileEditIcon: {
        right: 150,
        bottom: 0,
    },
    radioContainer: {
        marginBottom: 20,
    },
    pickerContainer: {
        backgroundColor: '#fff',
        borderRadius: 8,
        padding: 10,
    },
    phoneRow: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    verifyButton: {
        marginLeft: 10,
        backgroundColor: '#007bff',
        padding: 10,
        borderRadius: 8,
    },
    verifyText: {
        color: '#fff',
        fontSize: 14,
    },
});

// Enhanced FormGroup Component
const FormGroup = React.memo(({ children, index }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        const delay = index * 100; // Staggered animation
        const timer = setTimeout(() => {
            Animated.parallel([
                Animated.timing(fadeAnim, {
                    toValue: 1,
                    duration: 600,
                    useNativeDriver: true,
                }),
                Animated.timing(slideAnim, {
                    toValue: 0,
                    duration: 500,
                    useNativeDriver: true,
                }),
            ]).start();
        }, delay);

        return () => clearTimeout(timer);
    }, [fadeAnim, slideAnim, index]);

    return (
        <Animated.View
            style={[
                styles.formGroup,
                {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }],
                },
            ]}
        >
            {children}
        </Animated.View>
    );
});

FormGroup.displayName = 'FormGroup';

export default EditProfile;
