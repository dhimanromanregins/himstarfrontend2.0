import React, { useState, useEffect } from 'react';
import { View, StyleSheet, FlatList, Text, ActivityIndicator, TouchableOpacity, ToastAndroid, StatusBar, Platform } from 'react-native';
import { Card, Title, Paragraph } from 'react-native-paper';
import { referralHistory } from '../../actions/ApiActions';
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import Clipboard from '@react-native-clipboard/clipboard';


const ReferralHistory = ({ navigation }) => {
    const [referralHistoryData, setReferralHistoryData] = useState([]);
    const [referralCode, setReferrelCode] = useState('');
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchReferralHistory = async () => {
        try {
            const result = await referralHistory(navigation);
            console.log('Result:', result);
            if (result[0] === 200) {
                setReferralHistoryData(result[1].referral_history);
                setReferrelCode(result[1].referrel_code);
            }
        } catch (err) {
            console.log('Error:', err);
            setError('Failed to fetch referral history');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchReferralHistory();
    }, []);

    const handleCopyReferralCode = () => {
        Clipboard.setString(referralCode);
        ToastAndroid.show('Referral code copied!', ToastAndroid.SHORT);
    };

    const renderReferralItem = ({ item }) => {
        const isCompleted = item.status.toLowerCase() === 'completed';
        const statusColors = isCompleted 
            ? ['#27ae60', '#2ecc71'] 
            : ['#f39c12', '#e67e22'];

        return (
            <LinearGradient
                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                style={styles.referralCard}
            >
                <View style={styles.referralCardHeader}>
                    <View style={styles.referralUserInfo}>
                        <LinearGradient
                            colors={['#B94EA0', '#764ba2']}
                            style={styles.userIconContainer}
                        >
                            <Icon name="person" size={16} color="white" />
                        </LinearGradient>
                        <Text style={styles.referralUserName}>{item.invitee}</Text>
                    </View>
                    <LinearGradient
                        colors={statusColors}
                        style={styles.statusBadge}
                    >
                        <Text style={styles.statusText}>
                            {item.status.toUpperCase()}
                        </Text>
                    </LinearGradient>
                </View>
                <View style={styles.referralCardContent}>
                    <Text style={styles.referralCodeLabel}>Referral Code:</Text>
                    <Text style={styles.referralCodeValue}>{item.referral_code}</Text>
                </View>
            </LinearGradient>
        );
    };

    if (loading) {
        return (
            <View style={styles.container}>
                <StatusBar backgroundColor="#B94EA0" barStyle="light-content" />
                <LinearGradient 
                    colors={['#667eea', '#764ba2', '#f093fb']} 
                    start={{x: 0, y: 0}} 
                    end={{x: 1, y: 1}}
                    style={styles.loader}
                >
                    <LinearGradient
                        colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                        style={styles.loadingCard}
                    >
                        <ActivityIndicator size="large" color="#B94EA0" />
                        <Text style={styles.loadingText}>Loading referral history...</Text>
                    </LinearGradient>
                </LinearGradient>
            </View>
        );
    }

    if (error) {
        return (
            <View style={styles.container}>
                <StatusBar backgroundColor="#B94EA0" barStyle="light-content" />
                <LinearGradient 
                    colors={['#667eea', '#764ba2', '#f093fb']} 
                    start={{x: 0, y: 0}} 
                    end={{x: 1, y: 1}}
                    style={styles.errorContainer}
                >
                    <LinearGradient
                        colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                        style={styles.errorCard}
                    >
                        <Icon name="error" size={40} color="#e74c3c" />
                        <Text style={styles.errorText}>{error}</Text>
                        <TouchableOpacity onPress={fetchReferralHistory} style={styles.retryButton}>
                            <LinearGradient
                                colors={['#B94EA0', '#764ba2']}
                                style={styles.retryButtonGradient}
                            >
                                <Icon name="refresh" size={18} color="white" />
                                <Text style={styles.retryButtonText}>Retry</Text>
                            </LinearGradient>
                        </TouchableOpacity>
                    </LinearGradient>
                </LinearGradient>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <StatusBar backgroundColor="#B94EA0" barStyle="light-content" />
            
            {/* Enhanced Header with Gradient */}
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
                            <Icon name="arrow-back" size={24} color="#B94EA0" />
                        </View>
                    </TouchableOpacity>
                    <Text style={styles.title}>Referral History</Text>
                    <View style={styles.headerSpacer} />
                </View>
            </LinearGradient>

            <LinearGradient 
                colors={['#667eea', '#764ba2', '#f093fb']} 
                start={{x: 0, y: 0}} 
                end={{x: 1, y: 1}}
                style={{ flex: 1 }}
            >
                <View style={styles.contentContainer}>
                    {/* Referral Code Card */}
                    <LinearGradient
                        colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                        style={styles.referralCodeCard}
                    >
                        <View style={styles.referralCodeHeader}>
                            <LinearGradient
                                colors={['#B94EA0', '#764ba2']}
                                style={styles.codeIconContainer}
                            >
                                <Icon name="card-giftcard" size={20} color="white" />
                            </LinearGradient>
                            <Text style={styles.referralCodeTitle}>Your Referral Code</Text>
                        </View>
                        <View style={styles.referralCodeContent}>
                            <Text style={styles.referralCodeText}>{referralCode}</Text>
                            <TouchableOpacity onPress={handleCopyReferralCode} style={styles.copyButton}>
                                <LinearGradient
                                    colors={['#f093fb', '#f5576c']}
                                    style={styles.copyButtonGradient}
                                >
                                    <Icon name="content-copy" size={18} color="white" />
                                    <Text style={styles.copyButtonText}>Copy</Text>
                                </LinearGradient>
                            </TouchableOpacity>
                        </View>
                    </LinearGradient>

                    {/* History Section */}
                    <View style={styles.historySection}>
                        <LinearGradient
                            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                            style={styles.historySectionHeader}
                        >
                            <Icon name="history" size={20} color="#B94EA0" />
                            <Text style={styles.historySectionTitle}>Referral History</Text>
                        </LinearGradient>
                        
                        <FlatList
                            data={referralHistoryData}
                            keyExtractor={(item) => item.referral_code}
                            renderItem={renderReferralItem}
                            contentContainerStyle={styles.list}
                            ListEmptyComponent={
                                <LinearGradient
                                    colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.8)']}
                                    style={styles.emptyCard}
                                >
                                    <Icon name="person-add" size={40} color="#B94EA0" />
                                    <Text style={styles.emptyText}>No referrals found</Text>
                                    <Text style={styles.emptySubText}>Start sharing your code to earn rewards!</Text>
                                </LinearGradient>
                            }
                            showsVerticalScrollIndicator={false}
                        />
                    </View>
                </View>
            </LinearGradient>
        </View>
    );
};

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    // Header Styles (from ChangePassword.js pattern)
    header: {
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
    // Content Container
    contentContainer: {
        flex: 1,
        padding: 20,
    },
    // Referral Code Card
    referralCodeCard: {
        padding: 20,
        borderRadius: 20,
        marginBottom: 20,
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    referralCodeHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 15,
    },
    codeIconContainer: {
        width: 35,
        height: 35,
        borderRadius: 17.5,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    referralCodeTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#2c3e50',
        flex: 1,
    },
    referralCodeContent: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
    },
    referralCodeText: {
        fontSize: 18,
        fontWeight: '700',
        color: '#B94EA0',
        flex: 1,
        textShadowColor: 'rgba(0, 0, 0, 0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    copyButton: {
        borderRadius: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
    },
    copyButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 15,
        paddingVertical: 8,
        borderRadius: 15,
    },
    copyButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
        marginLeft: 5,
        textShadowColor: 'rgba(0, 0, 0, 0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    // History Section
    historySection: {
        flex: 1,
    },
    historySectionHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 15,
        borderRadius: 15,
        marginBottom: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
    },
    historySectionTitle: {
        fontSize: 18,
        fontWeight: '600',
        color: '#2c3e50',
        marginLeft: 10,
    },
    list: {
        paddingBottom: 20,
    },
    // Referral Card
    referralCard: {
        padding: 15,
        borderRadius: 15,
        marginBottom: 12,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
    },
    referralCardHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: 10,
    },
    referralUserInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    userIconContainer: {
        width: 30,
        height: 30,
        borderRadius: 15,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 10,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
    },
    referralUserName: {
        fontSize: 16,
        fontWeight: '600',
        color: '#2c3e50',
        flex: 1,
    },
    statusBadge: {
        paddingHorizontal: 10,
        paddingVertical: 4,
        borderRadius: 15,
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
    },
    statusText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 11,
        textTransform: 'uppercase',
    },
    referralCardContent: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 8,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0, 0, 0, 0.05)',
    },
    referralCodeLabel: {
        fontSize: 14,
        color: '#7f8c8d',
        fontWeight: '500',
        flex: 1,
    },
    referralCodeValue: {
        fontSize: 14,
        color: '#2c3e50',
        fontWeight: '600',
        flex: 1,
        textAlign: 'right',
    },
    // Loading States
    loader: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    loadingCard: {
        padding: 30,
        borderRadius: 20,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    loadingText: {
        marginTop: 15,
        fontSize: 16,
        color: '#2c3e50',
        fontWeight: '500',
    },
    // Error States
    errorContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 20,
    },
    errorCard: {
        padding: 30,
        borderRadius: 20,
        alignItems: 'center',
        elevation: 10,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 5 },
        shadowOpacity: 0.3,
        shadowRadius: 10,
    },
    errorText: {
        fontSize: 16,
        color: '#e74c3c',
        textAlign: 'center',
        marginVertical: 15,
        fontWeight: '500',
    },
    retryButton: {
        borderRadius: 15,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 5,
    },
    retryButtonGradient: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 15,
    },
    retryButtonText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 14,
        marginLeft: 5,
        textShadowColor: 'rgba(0, 0, 0, 0.1)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 2,
    },
    // Empty State
    emptyCard: {
        padding: 40,
        borderRadius: 20,
        alignItems: 'center',
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 5,
        marginTop: 20,
    },
    emptyText: {
        fontSize: 18,
        color: '#2c3e50',
        fontWeight: '600',
        marginTop: 15,
        textAlign: 'center',
    },
    emptySubText: {
        fontSize: 14,
        color: '#7f8c8d',
        textAlign: 'center',
        marginTop: 5,
        fontWeight: '500',
    },
});

export default ReferralHistory;
