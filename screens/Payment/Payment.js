import React, { useEffect, useState, useContext, useRef } from 'react'
import { NativeEventEmitter, StyleSheet, Text, View, TouchableOpacity, ToastAndroid, Modal, ActivityIndicator, LogBox, ScrollView, Animated, Easing } from 'react-native'
import PayUBizSdk from 'payu-non-seam-less-react';
import { sha512 } from 'js-sha512';
import { makePayment, deleteParticipant } from '../../actions/ApiActions';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Icon from 'react-native-vector-icons/Ionicons';
import LinearGradient from 'react-native-linear-gradient';
import { MainContext } from '../../others/MyContext';
import { BASE_URL } from '../../actions/APIs';


const Payment = ({ route, navigation }) => {
    const { setHomeReload } = useContext(MainContext);
    const { competition, amount, firstName, email, phone, reg_id } = route.params;
    // const [userId, setUserId] = useState(null);
    const currentDate = new Date().toLocaleDateString();
    const [loading, setLoading] = useState(false);
    
    // Animation refs
    const fadeAnim = useRef(new Animated.Value(0)).current;
    const slideAnim = useRef(new Animated.Value(50)).current;
    const scaleAnim = useRef(new Animated.Value(0.9)).current;
    const cardAnimations = useRef([...Array(6)].map(() => new Animated.Value(0))).current;

    const [key, setKey] = useState("wUKnWv");
    const [merchantSalt, setMerchantSalt] = useState("dfnpSUMPtmdP9T0UT02vyKseFpuUDxSu");

    const [ios_surl, setIosSurl] = useState(
        `${BASE_URL}api/success/`,
    );
    const [ios_furl, setIosFurl] = useState(
        `${BASE_URL}api/failure/`,
    );
    const [environment, setEnvironment] = useState(1 + '');
    const [android_surl, setAndroidSurl] = useState(
        `${BASE_URL}api/success/`,
    );
    const [android_furl, setAndroidFurl] = useState(
        `${BASE_URL}api/failure/`,
    );

    const [showCbToolbar, setShowCbToolbar] = useState(true);
    const [userCredential, setUserCredential] = useState('');
    const [primaryColor, setPrimaryColor] = useState('#B94EA0');

    const [secondaryColor, setSecondaryColor] = useState('#022daf');
    const [merchantName, setMerchantName] = useState('DEMO PAY U');
    const [merchantLogo, setMerchantLogo] = useState("");

    const [surePayCount, setSurePayCount] = useState(1);
    const [merchantResponseTimeout, setMerchantResponseTimeout] = useState(10000);
    const [autoApprove, setAutoApprove] = useState(false);
    const [merchantSMSPermission, setMerchantSMSPermission] = useState(false);
    const [
        showExitConfirmationOnCheckoutScreen,
        setShowExitConfirmationOnCheckoutScreen,
    ] = useState(true);
    const [
        showExitConfirmationOnPaymentScreen,
        setShowExitConfirmationOnPaymentScreen,
    ] = useState(true);

    const [autoSelectOtp, setAutoSelectOtp] = useState(true);

    const fetchUser = async () => {
        const id = await AsyncStorage.getItem('RegAuthId');
        if (!id) {
            ToastAndroid.show('Something went wrong, please try again!', ToastAndroid.SHORT);
            setLoading(false);
            navigation.goBack();
        }
        // setUserId(id);
    };

    useEffect(() => {
        LogBox.ignoreLogs(['new NativeEventEmitter']);
        fetchUser();
        
        // Start animations
        Animated.parallel([
            Animated.timing(fadeAnim, {
                toValue: 1,
                duration: 800,
                easing: Easing.out(Easing.quad),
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
            ...cardAnimations.map((anim, index) =>
                Animated.timing(anim, {
                    toValue: 1,
                    duration: 500,
                    delay: index * 100,
                    easing: Easing.out(Easing.back(1.1)),
                    useNativeDriver: true,
                })
            ),
        ]).start();
    }, []);

    requestSMSPermission = async () => {
        try {
            const granted = await PermissionsAndroid.request(
                PermissionsAndroid.PERMISSIONS.RECEIVE_SMS,
                {
                    title: 'PayU SMS Permission',
                    message:
                        'Pay U needs access to your sms to autofill OTP on Bank Pages ',
                    buttonNeutral: 'Ask Me Later',
                    buttonNegative: 'Cancel',
                    buttonPositive: 'OK',
                },
            );
            if (granted === PermissionsAndroid.RESULTS.GRANTED) {
                console.log('SMS Permission Granted!');
            } else {
                console.log('SMS Permission Denied');
            }
        } catch (err) {
            console.warn(err);
        }
    };
    displayAlert = async (status, value, successResponse = null) => {
        if (status === 'Success') {
            if (competition.competition_type === 'competition') {
                successResponse['competition'] = competition?.id;
            }
            else if (competition.competition_type === 'tournament') {
                successResponse['tournament'] = competition?.id;
                successResponse['tci'] = competition?.competition?.id;
            }
            else {
                ToastAndroid.show('You did a wrong payment, please contact to our supports team.', ToastAndroid.LONG);
                navigation.goBack();
                setLoading(false);
                return;
            }
            successResponse['user'] = reg_id;
            const result = await makePayment(navigation, successResponse);
            if (result[0] === 201) {
                setHomeReload(true);
                setLoading(false);
                navigation.navigate('ViewComp', { compId: competition.id, compType: competition.competition_type });
            }
            else {
                ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
                navigation.goBack();
            }
        };
        // Ensure the loading modal is hidden for any non-success outcome
        if (status !== 'Success') {
            setLoading(false);
        } else if (value && value.includes('canceled')) {
            // Extra safety: if the value explicitly mentions cancellation
            setLoading(false);
        }

        ToastAndroid.show(value, ToastAndroid.SHORT);
    };
    onPaymentSuccess = e => {
        console.log('Payment Success Data1:', e.merchantResponse);
        console.log('Payment Success Data2:', e.payuResponse);
        displayAlert('Success', "Registeration completed successfully.", JSON.parse(e.payuResponse));
    };

    onPaymentFailure = async e => {
        console.log('Payment failure Data1:', e.merchantResponse);
        console.log('Payment failure Data2:', e.payuResponse);
        
        // Delete participant from database when payment fails
        try {
            console.log('Deleting participant for competition ID:', competition.id);
            const deleteResult = await deleteParticipant(navigation, competition.id);
            if (deleteResult[0] === 200) {
                console.log('Participant deleted successfully');
            } else {
                console.log('Failed to delete participant:', deleteResult[1]);
            }
        } catch (error) {
            console.log('Error deleting participant:', error);
        }
        
        displayAlert('Fail', 'Payment failed, please try again!');
    };


    onPaymentCancel = async e => {
        console.log('onPaymentCancel isTxnInitiated -' + e);
        
        // Delete participant from database when payment is canceled
        try {
            console.log('Deleting participant for competition ID:', competition.id);
            const deleteResult = await deleteParticipant(navigation, competition.id);
            if (deleteResult[0] === 200) {
                console.log('Participant deleted successfully after cancellation');
            } else {
                console.log('Failed to delete participant after cancellation:', deleteResult[1]);
            }
        } catch (error) {
            console.log('Error deleting participant after cancellation:', error);
        }
        
        displayAlert('Cancel', 'Payment canceled.');
    };

    onError = async e => {
        console.log('Payment Error:', e)
        
        // Delete participant from database when payment error occurs
        try {
            console.log('Deleting participant for competition ID:', competition.id);
            const deleteResult = await deleteParticipant(navigation, competition.id);
            if (deleteResult[0] === 200) {
                console.log('Participant deleted successfully after error');
            } else {
                console.log('Failed to delete participant after error:', deleteResult[1]);
            }
        } catch (error) {
            console.log('Error deleting participant after payment error:', error);
        }
        
        displayAlert('onError', JSON.stringify(e));
    };


    calculateHash = data => {
        console.log('Calculate HASH1', data);
        var result = sha512(data);
        console.log('Calculate HASH2', result);
        return result;
    };

    sendBackHash = (hashName, hashData) => {
        var hashValue = calculateHash(hashData);
        var result = { [hashName]: hashValue };
        console.log('SEND bACK', result);
        PayUBizSdk.hashGenerated(result);
    };
    generateHash = e => {
        console.log('Generate hash1', e.hashName);
        console.log('Generate hash2', e.hashString);
        sendBackHash(e.hashName, e.hashString + merchantSalt);
    };

    useEffect(() => {
        const eventEmitter = new NativeEventEmitter(PayUBizSdk);
        payUOnPaymentSuccess = eventEmitter.addListener(
            'onPaymentSuccess',
            onPaymentSuccess,
        );
        payUOnPaymentFailure = eventEmitter.addListener(
            'onPaymentFailure',
            onPaymentFailure,
        );
        payUOnPaymentCancel = eventEmitter.addListener(
            'onPaymentCancel',
            onPaymentCancel,
        );
        payUOnError = eventEmitter.addListener('onError', onError);
        payUGenerateHash = eventEmitter.addListener('generateHash', generateHash);

        return () => {
            payUOnPaymentSuccess.remove();
            payUOnPaymentFailure.remove();
            payUOnPaymentCancel.remove();
            payUOnError.remove();
            payUGenerateHash.remove();
        };
    }, [merchantSalt]);

    const createPaymentParams = () => {
        var txnid = new Date().getTime().toString();
        var payUPaymentParams = {
            key: key,
            transactionId: txnid,
            amount: amount,
            productInfo: competition.name,
            firstName: firstName,
            email: email,
            phone: phone,
            ios_surl: ios_surl,
            ios_furl: ios_furl,
            android_surl: android_surl,
            android_furl: android_furl,
            environment: environment,
            userCredential: userCredential,
        };
        var payUCheckoutProConfig = {
            primaryColor: primaryColor,
            secondaryColor: secondaryColor,
            merchantName: merchantName,
            merchantLogo: merchantLogo,
            showExitConfirmationOnCheckoutScreen:
                showExitConfirmationOnCheckoutScreen,
            showExitConfirmationOnPaymentScreen: showExitConfirmationOnPaymentScreen,
            surePayCount: surePayCount,
            merchantResponseTimeout: merchantResponseTimeout,
            autoSelectOtp: autoSelectOtp,
            autoApprove: autoApprove,
            merchantSMSPermission: merchantSMSPermission,
            showCbToolbar: showCbToolbar,
            enforcePaymentList: [{ 'payment_type': "UPI" }, { 'payment_type': "CARD" }]
        };
        return {
            payUPaymentParams: payUPaymentParams,
            payUCheckoutProConfig: payUCheckoutProConfig,
        };
    };

    const launchPayment = () => {
        setLoading(true);
        PayUBizSdk.openCheckoutScreen(createPaymentParams());
    };

    const getCurrentDate = () => {
        const today = new Date();
        const day = String(today.getDate()).padStart(2, '0');
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const year = today.getFullYear();

        return `${day}-${month}-${year}`;
    };

    return (
        <View style={styles.container}>
            {/* Header with Gradient Background */}
            <LinearGradient
                colors={['#B94EA0', '#764ba2']}
                style={styles.headerGradient}>
                <Animated.View style={[styles.header, {
                    opacity: fadeAnim,
                    transform: [{ translateY: slideAnim }]
                }]}>
                    <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
                        <View style={styles.backButtonCircle}>
                            <Icon name="arrow-back" size={24} color="#B94EA0" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.headerText}>Checkout Details</Text>
                    <View style={styles.headerIcon}>
                        <Icon name="card-outline" size={24} color="white" />
                    </View>
                </Animated.View>
            </LinearGradient>

            <ScrollView 
                contentContainerStyle={styles.scrollContainer}
                showsVerticalScrollIndicator={false}>
                
                {/* Amount Summary Card */}
                <Animated.View style={[styles.summaryCard, {
                    opacity: fadeAnim,
                    transform: [{ scale: scaleAnim }]
                }]}>
                    <LinearGradient
                        colors={['#667eea', '#764ba2']}
                        style={styles.summaryGradient}>
                        <Icon name="wallet-outline" size={40} color="white" style={styles.summaryIcon} />
                        <Text style={styles.summaryLabel}>Total Amount</Text>
                        <Text style={styles.summaryAmount}>₹{amount}</Text>
                        <Text style={styles.summaryDate}>{getCurrentDate()}</Text>
                    </LinearGradient>
                </Animated.View>

                {/* Competition Details Card */}
                <Animated.View style={[styles.detailsCard, {
                    opacity: cardAnimations[0],
                    transform: [{
                        translateY: cardAnimations[0].interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                        }),
                    }],
                }]}>
                    <View style={styles.cardHeader}>
                        <Icon name="trophy-outline" size={24} color="#B94EA0" />
                        <Text style={styles.cardHeaderText}>Competition Details</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Competition Name</Text>
                        <Text style={styles.detailValue}>{competition.name}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Type</Text>
                        <Text style={styles.detailValue}>{competition.competition_type}</Text>
                    </View>
                </Animated.View>

                {/* Personal Information Card */}
                <Animated.View style={[styles.detailsCard, {
                    opacity: cardAnimations[1],
                    transform: [{
                        translateY: cardAnimations[1].interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                        }),
                    }],
                }]}>
                    <View style={styles.cardHeader}>
                        <Icon name="person-outline" size={24} color="#B94EA0" />
                        <Text style={styles.cardHeaderText}>Personal Information</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Name</Text>
                        <Text style={styles.detailValue}>{firstName}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Email</Text>
                        <Text style={styles.detailValue}>{email}</Text>
                    </View>
                    <View style={styles.detailRow}>
                        <Text style={styles.detailLabel}>Phone</Text>
                        <Text style={styles.detailValue}>{phone}</Text>
                    </View>
                </Animated.View>

                {/* Security Note Card */}
                <Animated.View style={[styles.noteCard, {
                    opacity: cardAnimations[2],
                    transform: [{
                        translateY: cardAnimations[2].interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                        }),
                    }],
                }]}>
                    <LinearGradient
                        colors={['#f093fb', '#f5576c']}
                        style={styles.noteGradient}>
                        <Icon name="shield-checkmark-outline" size={28} color="white" style={styles.noteIcon} />
                        <Text style={styles.noteTitle}>Secure Payment</Text>
                        <Text style={styles.noteText}>
                            Your payment is secured with end-to-end encryption. 
                            You will receive a confirmation email after successful payment.
                        </Text>
                    </LinearGradient>
                </Animated.View>

                {/* Payment Methods */}
                <Animated.View style={[styles.paymentMethodsCard, {
                    opacity: cardAnimations[3],
                    transform: [{
                        translateY: cardAnimations[3].interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                        }),
                    }],
                }]}>
                    <Text style={styles.paymentMethodsTitle}>Accepted Payment Methods</Text>
                    <View style={styles.paymentMethodsRow}>
                        <View style={styles.paymentMethod}>
                            <Icon name="card-outline" size={24} color="#B94EA0" />
                            <Text style={styles.paymentMethodText}>Cards</Text>
                        </View>
                        <View style={styles.paymentMethod}>
                            <Icon name="phone-portrait-outline" size={24} color="#B94EA0" />
                            <Text style={styles.paymentMethodText}>UPI</Text>
                        </View>
                        <View style={styles.paymentMethod}>
                            <Icon name="business-outline" size={24} color="#B94EA0" />
                            <Text style={styles.paymentMethodText}>Net Banking</Text>
                        </View>
                    </View>
                </Animated.View>

                {/* Checkout Button */}
                <Animated.View style={[{
                    opacity: cardAnimations[4],
                    transform: [{
                        translateY: cardAnimations[4].interpolate({
                            inputRange: [0, 1],
                            outputRange: [30, 0],
                        }),
                    }],
                }]}>
                    <TouchableOpacity 
                        style={styles.checkoutButton} 
                        onPress={launchPayment}
                        activeOpacity={0.8}>
                        <LinearGradient
                            colors={['#B94EA0', '#764ba2']}
                            style={styles.checkoutGradient}>
                            <Icon name="card-outline" size={24} color="white" style={styles.checkoutIcon} />
                            <Text style={styles.checkoutButtonText}>Proceed to Checkout</Text>
                            <Icon name="arrow-forward" size={20} color="white" />
                        </LinearGradient>
                    </TouchableOpacity>
                </Animated.View>

            </ScrollView>

            {/* Enhanced Loading Modal */}
            <Modal transparent={true} animationType="fade" visible={loading}>
                <View style={styles.loaderContainer}>
                    <View style={styles.loaderCard}>
                        <LinearGradient
                            colors={['#B94EA0', '#764ba2']}
                            style={styles.loaderGradient}>
                            <ActivityIndicator size="large" color="white" />
                            <Text style={styles.loaderText}>Processing Payment...</Text>
                            <Text style={styles.loaderSubtext}>Please wait while we secure your transaction</Text>
                        </LinearGradient>
                    </View>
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
    headerGradient: {
        paddingTop: 50,
        paddingBottom: 30,
        borderBottomLeftRadius: 25,
        borderBottomRightRadius: 25,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 20,
    },
    backButton: {
        padding: 5,
    },
    backButtonCircle: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 4,
    },
    headerText: {
        fontSize: 24,
        fontWeight: 'bold',
        color: 'white',
        textAlign: 'center',
        flex: 1,
    },
    headerIcon: {
        width: 40,
        height: 40,
        justifyContent: 'center',
        alignItems: 'center',
        borderRadius: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.1)',
    },
    scrollContainer: {
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: 20,
        paddingBottom: 30,
    },
    summaryCard: {
        marginBottom: 25,
        borderRadius: 20,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        overflow: 'hidden',
    },
    summaryGradient: {
        paddingVertical: 30,
        paddingHorizontal: 25,
        alignItems: 'center',
        justifyContent: 'center',
    },
    summaryIcon: {
        marginBottom: 10,
    },
    summaryLabel: {
        fontSize: 16,
        color: 'rgba(255, 255, 255, 0.8)',
        fontWeight: '500',
        marginBottom: 5,
    },
    summaryAmount: {
        fontSize: 36,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 5,
    },
    summaryDate: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.7)',
        fontWeight: '400',
    },
    detailsCard: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginBottom: 20,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
    },
    cardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 20,
        paddingBottom: 15,
        borderBottomWidth: 1,
        borderBottomColor: '#f1f2f6',
    },
    cardHeaderText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2c3e50',
        marginLeft: 10,
    },
    detailRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#f8f9fa',
    },
    detailLabel: {
        fontSize: 16,
        color: '#7f8c8d',
        fontWeight: '500',
        flex: 1,
    },
    detailValue: {
        fontSize: 16,
        color: '#2c3e50',
        fontWeight: '600',
        flex: 2,
        textAlign: 'right',
    },
    noteCard: {
        marginBottom: 25,
        borderRadius: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
        overflow: 'hidden',
    },
    noteGradient: {
        padding: 20,
        alignItems: 'center',
    },
    noteIcon: {
        marginBottom: 10,
    },
    noteTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: 'white',
        marginBottom: 10,
    },
    noteText: {
        fontSize: 14,
        color: 'rgba(255, 255, 255, 0.9)',
        textAlign: 'center',
        lineHeight: 20,
        fontWeight: '400',
    },
    paymentMethodsCard: {
        backgroundColor: '#fff',
        borderRadius: 15,
        padding: 20,
        marginBottom: 30,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
    },
    paymentMethodsTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#2c3e50',
        marginBottom: 15,
        textAlign: 'center',
    },
    paymentMethodsRow: {
        flexDirection: 'row',
        justifyContent: 'space-around',
        alignItems: 'center',
    },
    paymentMethod: {
        alignItems: 'center',
        padding: 15,
        borderRadius: 12,
        backgroundColor: '#f8f9fa',
        minWidth: 80,
    },
    paymentMethodText: {
        fontSize: 12,
        color: '#B94EA0',
        fontWeight: '600',
        marginTop: 8,
    },
    checkoutButton: {
        borderRadius: 15,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
        overflow: 'hidden',
        marginBottom: 20,
    },
    checkoutGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 18,
        paddingHorizontal: 30,
        gap: 10,
    },
    checkoutIcon: {
        marginRight: 5,
    },
    checkoutButtonText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        flex: 1,
        textAlign: 'center',
    },
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.7)',
        paddingHorizontal: 40,
    },
    loaderCard: {
        borderRadius: 20,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
        overflow: 'hidden',
        width: '100%',
        maxWidth: 300,
    },
    loaderGradient: {
        paddingVertical: 40,
        paddingHorizontal: 30,
        alignItems: 'center',
        justifyContent: 'center',
    },
    loaderText: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
        marginTop: 20,
        textAlign: 'center',
    },
    loaderSubtext: {
        color: 'rgba(255, 255, 255, 0.8)',
        fontSize: 14,
        fontWeight: '400',
        marginTop: 8,
        textAlign: 'center',
        lineHeight: 18,
    },
});

export default Payment;
