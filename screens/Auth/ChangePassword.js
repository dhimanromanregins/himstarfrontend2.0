import React, { useState, useRef, useEffect } from 'react';
import {
    View,
    Text,
    TextInput,
    StyleSheet,
    TouchableOpacity,
    Modal,
    ActivityIndicator,
    ScrollView,
    ToastAndroid,
    Animated,
    Easing,
    Platform,
    KeyboardAvoidingView,
} from 'react-native';
import { updateProfile } from '../../actions/ApiActions';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import LoadingAnimation from '../Profile/LoadingAnimation';


const ChangePassword = ({ navigation }) => {
    const [loading, setLoading] = useState(false);
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    
    // Enhanced Animation values
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const buttonScale = useRef(new Animated.Value(1)).current;
    const [errors, setErrors] = useState({});
    
    useEffect(() => {
        // Enhanced entrance animation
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

    const validateForm = () => {
        const newErrors = {};
        
        if (!newPassword) {
            newErrors.newPassword = 'New password is required';
        } else if (newPassword.length < 6) {
            newErrors.newPassword = 'Password must be at least 6 characters';
        }
        
        if (!confirmPassword) {
            newErrors.confirmPassword = 'Please confirm your password';
        } else if (newPassword !== confirmPassword) {
            newErrors.confirmPassword = 'Passwords do not match';
        }
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleChangePassword = async() => {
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
        
        if (!validateForm()) {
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
        const result = await updateProfile(navigation, {password: newPassword});
        console.log(newPassword, 'result>>>>', result);
        if (result[0] === 200){
            ToastAndroid.show('Password changed successfully.', ToastAndroid.SHORT);
            navigation.goBack();
        }
        else{
            ToastAndroid.show(result[1], ToastAndroid.SHORT);
        }
        setLoading(false);
    };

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
                    <Text style={styles.title}>Change Password</Text>
                    <View style={styles.headerSpacer} />
                </Animated.View>
            </LinearGradient>

            <KeyboardAvoidingView 
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                style={styles.keyboardContainer}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 60 : 0}
            >
                <ScrollView 
                    contentContainerStyle={styles.scrollContainer}
                    showsVerticalScrollIndicator={false}
                    bounces={true}
                >
                    {/* Enhanced Form Fields */}
                    <FormGroup index={0}>
                        <Text style={styles.label}>New Password</Text>
                        <View style={styles.inputContainer}>
                            <Icon name="lock" size={20} color="#B94EA0" style={styles.inputIcon} />
                            <TextInput
                                style={[
                                    styles.input,
                                    errors.newPassword && styles.inputError
                                ]}
                                secureTextEntry={!showNewPassword}
                                value={newPassword}
                                onChangeText={(text) => {
                                    setNewPassword(text);
                                    if (errors.newPassword) {
                                        setErrors(prev => ({ ...prev, newPassword: null }));
                                    }
                                }}
                                placeholder="Enter new password"
                                placeholderTextColor="#999"
                            />
                            <TouchableOpacity 
                                onPress={() => setShowNewPassword(!showNewPassword)} 
                                style={styles.eyeIcon}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name={showNewPassword ? 'visibility' : 'visibility-off'}
                                    size={20}
                                    color="#999"
                                />
                            </TouchableOpacity>
                        </View>
                        {errors.newPassword && <Text style={styles.errorText}>{errors.newPassword}</Text>}
                    </FormGroup>

                    <FormGroup index={1}>
                        <Text style={styles.label}>Confirm Password</Text>
                        <View style={styles.inputContainer}>
                            <Icon name="lock" size={20} color="#B94EA0" style={styles.inputIcon} />
                            <TextInput
                                style={[
                                    styles.input,
                                    errors.confirmPassword && styles.inputError
                                ]}
                                secureTextEntry={!showConfirmPassword}
                                value={confirmPassword}
                                onChangeText={(text) => {
                                    setConfirmPassword(text);
                                    if (errors.confirmPassword) {
                                        setErrors(prev => ({ ...prev, confirmPassword: null }));
                                    }
                                }}
                                placeholder="Confirm new password"
                                placeholderTextColor="#999"
                            />
                            <TouchableOpacity 
                                onPress={() => setShowConfirmPassword(!showConfirmPassword)} 
                                style={styles.eyeIcon}
                                activeOpacity={0.7}
                            >
                                <Icon
                                    name={showConfirmPassword ? 'visibility' : 'visibility-off'}
                                    size={20}
                                    color="#999"
                                />
                            </TouchableOpacity>
                        </View>
                        {errors.confirmPassword && <Text style={styles.errorText}>{errors.confirmPassword}</Text>}
                    </FormGroup>

                    {/* Enhanced Submit Button */}
                    <Animated.View style={{
                        transform: [{ scale: buttonScale }],
                        marginTop: 40,
                        marginBottom: 20
                    }}>
                        <TouchableOpacity 
                            style={styles.submitButtonContainer} 
                            onPress={handleChangePassword}
                            activeOpacity={0.9}
                            disabled={loading}
                        >
                            <LinearGradient
                                colors={loading ? ['#ccc', '#999'] : ['#B94EA0', '#764ba2']}
                                style={styles.submitButton}
                                start={{x: 0, y: 0}}
                                end={{x: 1, y: 1}}
                            >
                                {loading ? (
                                    <ActivityIndicator size="small" color="#fff" />
                                ) : (
                                    <>
                                        <Icon name="security" size={24} color="#fff" style={styles.submitButtonIcon} />
                                        <Text style={styles.submitButtonText}>Change Password</Text>
                                    </>
                                )}
                            </LinearGradient>
                        </TouchableOpacity>
                    </Animated.View>
                </ScrollView>
            </KeyboardAvoidingView>

            {/* Enhanced Loading Modal */}
            <Modal transparent={true} animationType="fade" visible={loading}>
                <View style={styles.loaderContainer}>
                    <LoadingAnimation size={80} colors={['#B94EA0', '#764ba2', '#f093fb']} />
                    <Text style={styles.loadingText}>Updating password...</Text>
                </View>
            </Modal>
        </View>
    );
};

// Enhanced FormGroup Component
const FormGroup = React.memo(({ children, index }) => {
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(20)).current;

    useEffect(() => {
        const delay = index * 150; // Staggered animation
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
    keyboardContainer: {
        flex: 1,
    },
    scrollContainer: {
        paddingHorizontal: 20,
        paddingTop: 30,
        paddingBottom: 30,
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
    eyeIcon: {
        marginLeft: 10,
        padding: 5,
    },
    inputError: {
        borderColor: '#e74c3c',
        borderWidth: 2,
    },
    errorText: {
        color: '#e74c3c',
        fontSize: 14,
        marginTop: 5,
        marginLeft: 5,
        fontWeight: '500',
    },
    
    // Enhanced Submit Button
    submitButtonContainer: {
        borderRadius: 25,
        elevation: 10,
        shadowColor: '#B94EA0',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.4,
        shadowRadius: 10,
    },
    submitButton: {
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        paddingVertical: 18,
        paddingHorizontal: 40,
        borderRadius: 25,
    },
    submitButtonIcon: {
        marginRight: 10,
    },
    submitButtonText: {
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
});

export default ChangePassword;
