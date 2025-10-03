import { useEffect, useState } from "react";
import { getPaymentHistory } from "../../actions/ApiActions";
import { 
    ToastAndroid, 
    ActivityIndicator, 
    Modal, 
    StyleSheet, 
    View, 
    Text, 
    FlatList, 
    ImageBackground,
    TouchableOpacity,
    StatusBar,
    Platform
} from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import { BASE_URL } from "../../actions/APIs";


export default PaymentHistory = ({ navigation }) => {
    const [paymentData, setPaymentData] = useState([]);
    const [loading, setLoading] = useState(true);

    // Helper function to construct proper banner image URLs using Home.js pattern
    const getBannerImageUrl = (item) => {
        let imageUrl = '';
        
        // Use exact same logic as Home.js getCompetitionImageUrl
        if (item?.banner_image) {
            if (item.banner_image.includes('media') || item.banner_image.startsWith('/media')) {
                imageUrl = BASE_URL + (item.banner_image.startsWith('/') ? item.banner_image.slice(1) : item.banner_image);
            } else if (item.banner_image.startsWith('http')) {
                imageUrl = item.banner_image;
            } else {
                imageUrl = BASE_URL + 'media/' + item.banner_image;
            }
        } else if (item?.file_uri) {
            imageUrl = item.file_uri.startsWith('http') ? item.file_uri : BASE_URL + item.file_uri;
        } else if (item?.banner) {
            if (item.banner.includes('media') || item.banner.startsWith('/media')) {
                imageUrl = BASE_URL + (item.banner.startsWith('/') ? item.banner.slice(1) : item.banner);
            } else if (item.banner.startsWith('http')) {
                imageUrl = item.banner;
            } else {
                imageUrl = BASE_URL + 'media/' + item.banner;
            }
        }
        
        return imageUrl || null;
    };

    const fetchPaymentData = async () => {
        const result = await getPaymentHistory();
        if (result[0] === 200) {
            setPaymentData(result[1]);
        } else {
            ToastAndroid.show(result[1], ToastAndroid.SHORT);
        }
        setLoading(false);
    };

    useEffect(() => {
        fetchPaymentData();
    }, []);

    const renderPaymentItem = ({ item }) => {
        const isSuccess = item.status === "success";
        const statusColors = isSuccess 
            ? ['#27ae60', '#2ecc71'] 
            : ['#e74c3c', '#c0392b'];
        
        const bannerUrl = getBannerImageUrl(item);
        console.log('Rendering payment item:', item?.productinfo, 'with banner URL:', bannerUrl);

        return (
            <LinearGradient
                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                style={styles.card}
            >
                {/* Competition Banner */}
                <View style={styles.cardImageContainer}>
                    {bannerUrl ? (
                        <ImageBackground 
                            source={{ uri: bannerUrl }} 
                            style={styles.cardHeader}
                            imageStyle={styles.cardHeaderImage}

                        >
                            <LinearGradient
                                colors={['transparent', 'rgba(0,0,0,0.7)']}
                                style={styles.cardTitleOverlay}
                            >
                                <Text style={styles.cardTitle}>{item.productinfo}</Text>
                            </LinearGradient>
                        </ImageBackground>
                    ) : (
                        <View style={styles.fallbackImageContainer}>
                            <LinearGradient
                                colors={['#B94EA0', '#764ba2']}
                                style={styles.fallbackBackground}
                            >
                                <Icon name="image" size={40} color="white" />
                                <Text style={styles.cardTitle}>{item.productinfo}</Text>
                                <Text style={styles.noImageText}>No image available</Text>
                            </LinearGradient>
                        </View>
                    )}
                </View>
                
                {/* Payment Details */}
                <View style={styles.cardBody}>
                    {/* User Info Row */}
                    <View style={styles.detailRow}>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#B94EA0', '#764ba2']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="person" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Customer</Text>
                                <Text style={styles.detailValue}>{item.firstname}</Text>
                            </View>
                        </View>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#f093fb', '#f5576c']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="email" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Email</Text>
                                <Text style={styles.detailValue} numberOfLines={1}>{item.email}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Payment Info Row */}
                    <View style={styles.detailRow}>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#667eea', '#764ba2']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="phone" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Phone</Text>
                                <Text style={styles.detailValue}>{item.phone}</Text>
                            </View>
                        </View>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#27ae60', '#2ecc71']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="currency-rupee" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Amount</Text>
                                <Text style={styles.detailValue}>₹{item.amount}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Status & Mode Row */}
                    <View style={styles.detailRow}>
                        <View style={styles.detailItem}>
                            <View style={styles.statusContainer}>
                                <LinearGradient
                                    colors={statusColors}
                                    style={styles.statusBadge}
                                >
                                    <Icon name={isSuccess ? "check-circle" : "error"} size={14} color="white" />
                                    <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
                                </LinearGradient>
                            </View>
                        </View>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#9b59b6', '#8e44ad']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="credit-card" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Mode</Text>
                                <Text style={styles.detailValue}>{item.mode}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Date & Transaction ID Row */}
                    <View style={styles.detailRow}>
                        <View style={styles.detailItem}>
                            <View style={styles.detailIconContainer}>
                                <LinearGradient
                                    colors={['#f39c12', '#e67e22']}
                                    style={styles.detailIcon}
                                >
                                    <Icon name="event" size={16} color="white" />
                                </LinearGradient>
                            </View>
                            <View style={styles.detailTextContainer}>
                                <Text style={styles.detailLabel}>Date</Text>
                                <Text style={styles.detailValue}>{new Date(item.created_at).toLocaleDateString()}</Text>
                            </View>
                        </View>
                    </View>

                    {/* Transaction ID */}
                    <View style={styles.transactionRow}>
                        <View style={styles.detailIconContainer}>
                            <LinearGradient
                                colors={['#34495e', '#2c3e50']}
                                style={styles.detailIcon}
                            >
                                <Icon name="receipt" size={16} color="white" />
                            </LinearGradient>
                        </View>
                        <View style={styles.transactionTextContainer}>
                            <Text style={styles.detailLabel}>Transaction ID</Text>
                            <Text style={styles.transactionId} numberOfLines={1}>{item.txnid}</Text>
                        </View>
                    </View>
                </View>
            </LinearGradient>
        );
    };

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
                    <Text style={styles.title}>Payment History</Text>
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
                    {/* Loading Modal */}
                    <Modal transparent={true} animationType="fade" visible={loading}>
                        <View style={styles.loaderContainer}>
                            <LinearGradient
                                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                                style={styles.loadingCard}
                            >
                                <ActivityIndicator size="large" color="#B94EA0" />
                                <Text style={styles.loadingText}>Loading payment history...</Text>
                            </LinearGradient>
                        </View>
                    </Modal>
                    
                    {!loading && paymentData.length > 0 ? (
                        <>
                            {/* History Section Header */}
                            <LinearGradient
                                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                                style={styles.historySectionHeader}
                            >
                                <Icon name="payment" size={20} color="#B94EA0" />
                                <Text style={styles.historySectionTitle}>Payment Records</Text>
                            </LinearGradient>
                            
                            <FlatList
                                data={paymentData}
                                keyExtractor={(item) => item.id.toString()}
                                renderItem={renderPaymentItem}
                                contentContainerStyle={styles.listContainer}
                                showsVerticalScrollIndicator={false}
                            />
                        </>
                    ) : (
                        !loading && (
                            <LinearGradient
                                colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.8)']}
                                style={styles.emptyCard}
                            >
                                <Icon name="receipt-long" size={50} color="#B94EA0" />
                                <Text style={styles.emptyText}>No payment records found</Text>
                                <Text style={styles.emptySubText}>Your payment history will appear here</Text>
                            </LinearGradient>
                        )
                    )}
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
    // History Section Header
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
    // List Container
    listContainer: {
        paddingBottom: 20,
    },
    // Payment Card
    card: {
        borderRadius: 20,
        marginBottom: 15,
        elevation: 8,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.25,
        shadowRadius: 8,
        overflow: 'hidden',
    },
    cardImageContainer: {
        height: 140,
        overflow: 'hidden',
    },
    cardHeader: {
        flex: 1,
        justifyContent: 'flex-end',
    },
    cardHeaderImage: {
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
    },
    cardTitleOverlay: {
        padding: 15,
        paddingTop: 40,
    },
    fallbackImageContainer: {
        height: 140,
        overflow: 'hidden',
    },
    fallbackBackground: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 15,
    },
    cardTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#fff',
        textAlign: 'center',
        textShadowColor: 'rgba(0, 0, 0, 0.8)',
        textShadowOffset: { width: 0, height: 1 },
        textShadowRadius: 3,
        marginTop: 8,
    },
    noImageText: {
        fontSize: 12,
        color: 'rgba(255, 255, 255, 0.8)',
        textAlign: 'center',
        marginTop: 4,
        fontStyle: 'italic',
    },
    cardBody: {
        padding: 20,
    },
    // Detail Rows
    detailRow: {
        flexDirection: 'row',
        marginBottom: 15,
        justifyContent: 'space-between',
    },
    detailItem: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        marginHorizontal: 5,
    },
    detailIconContainer: {
        marginRight: 10,
    },
    detailIcon: {
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        elevation: 2,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.15,
        shadowRadius: 2,
    },
    detailTextContainer: {
        flex: 1,
    },
    detailLabel: {
        fontSize: 12,
        color: '#7f8c8d',
        fontWeight: '500',
        textTransform: 'uppercase',
        letterSpacing: 0.5,
        marginBottom: 2,
    },
    detailValue: {
        fontSize: 14,
        color: '#2c3e50',
        fontWeight: '600',
    },
    // Status Badge
    statusContainer: {
        flex: 1,
        alignItems: 'flex-start',
    },
    statusBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingHorizontal: 10,
        paddingVertical: 6,
        borderRadius: 15,
        elevation: 3,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.2,
        shadowRadius: 3,
    },
    statusText: {
        color: 'white',
        fontWeight: '600',
        fontSize: 12,
        marginLeft: 4,
        textTransform: 'uppercase',
    },
    // Transaction Row (Full Width)
    transactionRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 10,
        paddingTop: 15,
        borderTopWidth: 1,
        borderTopColor: 'rgba(0, 0, 0, 0.05)',
    },
    transactionTextContainer: {
        flex: 1,
    },
    transactionId: {
        fontSize: 13,
        color: '#2c3e50',
        fontWeight: '600',
        fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
    },
    // Loading States
    loaderContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
        marginTop: 50,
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
