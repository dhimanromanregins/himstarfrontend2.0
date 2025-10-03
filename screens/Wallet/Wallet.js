import React, { useState, useEffect } from "react";
import { View, Text, Modal, TextInput, TouchableOpacity, FlatList, ScrollView, Alert, ToastAndroid, ActivityIndicator, Platform, StatusBar, StyleSheet } from "react-native";
import Icon from 'react-native-vector-icons/MaterialIcons';
import LinearGradient from 'react-native-linear-gradient';
import { fetchUserBank, deleteUserBank, saveUserBank, walletHistory, withdrawReqCreate , profile} from "../../actions/ApiActions";

const Wallet = ({ navigation }) => {
  const [showBankModal, setShowBankModal] = useState(false);
  const [showWithdrawModal, setShowWithdrawModal] = useState(false);
  const [walletHistoryData, setWalletHistory] = useState([]);
  const [profileData, setProfileData] = useState({});
  const [bankDetails, setBankDetails] = useState({
    account_holder_name: "",
    account_number: "",
    ifsc_code: "",
    bank_name: "",
    branch_name: "",
  });
  const [remaining_amount, setRemainingAmount ] = useState(0);
  const [loading, setLoading] = useState(false);


  const [savedBankDetails, setSavedBankDetails] = useState(null); // Store the saved bank details
  const [withdrawAmount, setWithdrawAmount] = useState(null);

  const fetchWithdrawHistory = async()=>{
    setLoading(true);
    const result = await walletHistory(navigation);
    if (result[0] === 200){
      console.log('Result:', result);
      setWalletHistory(result[1].wallet_history);
      setRemainingAmount(result[1].amount)
    }
    else{
      ToastAndroid.show('Something went wrog!', ToastAndroid.SHORT);
    }
    setLoading(false);
  }


//   const fetchprofile = async () => {
//     console.log('Fetching profile...');
//     try {
//         const result = await profile(navigation); 

//         if (result[0] === 200) {
//             setProfileData(result[1]);
//             console.log(result[1], '---------');
//         } else {
//             ToastAndroid.show(result[1], ToastAndroid.SHORT);
//         }
//     } catch (error) {
//         console.error('Error fetching profile:', error);
//         ToastAndroid.show('Failed to fetch profile.', ToastAndroid.SHORT);
//     }
// };

// useEffect(() => {
//     const intervalId = setInterval(() => {
//         fetchprofile();
//         fetchWithdrawHistory();
//     }, 1000);
//     return () => clearInterval(intervalId);
// }, [navigation]);
 

  const createWithdrawHistory = async()=>{
    if (withdrawAmount < 1 || withdrawAmount > remaining_amount){
      ToastAndroid.show('Please enter valid amount.', ToastAndroid.SHORT);
      return;
    };
    setLoading(true);
    const result = await withdrawReqCreate(navigation, withdrawAmount);
    if (result[0] === 201){
      setWalletHistory(result[1].withdrawal_history);
      setRemainingAmount(result[1].amount)
      setShowWithdrawModal(false)
    }
    else{
      ToastAndroid.show('Something went wrog!', ToastAndroid.SHORT);
    }
    setLoading(false);
  }

  // Function to get the user ID from AsyncStorag

  // Fetch Bank Details of a user
  const fetchBankDetails = async () => {
    setLoading(true);
    const result = await fetchUserBank(navigation);
    if (result[0] === 200){
      setSavedBankDetails(result[1]);
    }
    else{
      ToastAndroid.show('No Bank Account Attached to this Profile', ToastAndroid.SHORT);
    }
    setLoading(false);
  };

  // Post Bank Details to the API
  const handleSaveBankDetails = async () => {
    setLoading(true);
    const result = await saveUserBank(navigation, bankDetails);
    if (result[0] === 201){
      setSavedBankDetails(result[1]);
      ToastAndroid.show('Your bank has been added successfully.', ToastAndroid.SHORT);
      setShowBankModal(false);
    }
    else{
      ToastAndroid.show('Somwthing went wrong!', ToastAndroid.SHORT);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchBankDetails();
    fetchWithdrawHistory();
  }, []);

  const deleteBank = async () => {
    Alert.alert(
      "Delete Bank Account",
      "Are you sure you want to delete this bank account?",
      [
        {
          text: "Cancel",
          onPress: () => console.log("Delete canceled"),
          style: "cancel",
        },
        {
          text: "Yes, Delete",
          onPress: async () => {
            setLoading(true);
            const result = await deleteUserBank(navigation, savedBankDetails.id);
            if (result[0] === 200){
              setSavedBankDetails(null);
              ToastAndroid.show('Your bank has been deleted successfully!', ToastAndroid.SHORT);
            }
            else{
              ToastAndroid.show('Something went wrong!', ToastAndroid.SHORT);
            }
            setLoading(false);
          },
        },
      ],
      { cancelable: true }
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
          <Text style={styles.title}>My Wallet</Text>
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

        {/* Wallet Balance Section */}
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
          style={styles.balanceCard}
        >
          <View style={styles.balanceHeader}>
            <Text style={styles.balanceTitle}>Wallet Balance</Text>
            <LinearGradient
              colors={['#B94EA0', '#764ba2']}
              style={styles.walletIconContainer}
            >
              <Icon name="account-balance-wallet" size={24} color="white" />
            </LinearGradient>
          </View>
          <View style={styles.balanceAmountContainer}>
            <Text style={styles.currencySymbol}>₹</Text>
            <Text style={styles.balanceAmount}>{remaining_amount}</Text>
            <Text style={styles.currencyCode}>INR</Text>
          </View>
        </LinearGradient>

      {/* Add Bank Button */}
      {!savedBankDetails && 
        <TouchableOpacity
          style={styles.actionButton}
          onPress={() => setShowBankModal(true)}
        >
          <LinearGradient
            colors={['#B94EA0', '#764ba2']}
            style={styles.gradientButton}
            start={{x: 0, y: 0}}
            end={{x: 1, y: 0}}
          >
            <Icon name="credit-card" size={20} color="white" />
            <Text style={styles.buttonText}>Add Bank Account</Text>
          </LinearGradient>
        </TouchableOpacity>
      }

      {/* Display Bank Details if available */}
      {savedBankDetails && (
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
          style={styles.bankDetailsCard}
        >
          <TouchableOpacity onPress={deleteBank} style={styles.deleteButton}>
            <LinearGradient
              colors={['#e74c3c', '#c0392b']}
              style={styles.deleteButtonGradient}
            >
              <Icon name='close' size={18} color='white' />
            </LinearGradient>
          </TouchableOpacity>
          
          <View style={styles.bankHeaderContainer}>
            <LinearGradient
              colors={['#B94EA0', '#764ba2']}
              style={styles.bankIconContainer}
            >
              <Icon name='account-balance' size={20} color='white' />
            </LinearGradient>
            <Text style={styles.bankTitle}>Your Bank Details</Text>
          </View>

          <View style={styles.bankDetailsContainer}>
            <View style={styles.bankDetailRow}>
              <Text style={styles.bankDetailLabel}>Account Holder:</Text>
              <Text style={styles.bankDetailValue}>{savedBankDetails.account_holder_name}</Text>
            </View>
            <View style={styles.bankDetailRow}>
              <Text style={styles.bankDetailLabel}>Account Number:</Text>
              <Text style={styles.bankDetailValue}>{savedBankDetails.account_number}</Text>
            </View>
            <View style={styles.bankDetailRow}>
              <Text style={styles.bankDetailLabel}>IFSC Code:</Text>
              <Text style={styles.bankDetailValue}>{savedBankDetails.ifsc_code}</Text>
            </View>
            <View style={styles.bankDetailRow}>
              <Text style={styles.bankDetailLabel}>Bank Name:</Text>
              <Text style={styles.bankDetailValue}>{savedBankDetails.bank_name}</Text>
            </View>
            <View style={styles.bankDetailRow}>
              <Text style={styles.bankDetailLabel}>Branch:</Text>
              <Text style={styles.bankDetailValue}>{savedBankDetails.branch_name}</Text>
            </View>
          </View>
        </LinearGradient>
      )}

      {/* Withdraw Button */}
      <TouchableOpacity
        style={styles.actionButton}
        onPress={() => savedBankDetails ? setShowWithdrawModal(true) : ToastAndroid.show('Please add your bank details to withdraw your balance.', ToastAndroid.SHORT)}
      >
        <LinearGradient
          colors={['#f093fb', '#f5576c']}
          style={styles.gradientButton}
          start={{x: 0, y: 0}}
          end={{x: 1, y: 0}}
        >
          <Icon name="arrow-downward" size={20} color="white" />
          <Text style={styles.buttonText}>Withdraw Funds</Text>
        </LinearGradient>
      </TouchableOpacity>

      {/* Withdraw Modal */}
      <Modal visible={showWithdrawModal} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <LinearGradient
            colors={['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.95)']}
            style={styles.modalContainer}
          >
            <View style={styles.modalHeader}>
              <LinearGradient
                colors={['#f093fb', '#f5576c']}
                style={styles.modalIconContainer}
              >
                <Icon name="arrow-downward" size={20} color="white" />
              </LinearGradient>
              <Text style={styles.modalTitle}>Withdraw Funds</Text>
            </View>
            
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Amount to Withdraw</Text>
              <TextInput
                style={styles.modalTextInput}
                placeholder="Enter amount (₹)"
                keyboardType="numeric"
                value={withdrawAmount}
                onChangeText={setWithdrawAmount}
                placeholderTextColor="#bdc3c7"
              />
            </View>
            
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={styles.modalButton}
                onPress={createWithdrawHistory}
              >
                <LinearGradient
                  colors={['#f093fb', '#f5576c']}
                  style={styles.modalButtonGradient}
                >
                  <Text style={styles.modalButtonText}>Withdraw</Text>
                </LinearGradient>
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.modalButton}
                onPress={() => {setShowWithdrawModal(false); setWithdrawAmount(null);}}
              >
                <LinearGradient
                  colors={['#bdc3c7', '#95a5a6']}
                  style={styles.modalButtonGradient}
                >
                  <Text style={styles.modalButtonText}>Cancel</Text>
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      </Modal>

      {/* Add Bank Details Modal */}
      <Modal visible={showBankModal} animationType="fade" transparent={true}>
        <View style={styles.modalOverlay}>
          <ScrollView 
            contentContainerStyle={styles.modalScrollContainer}
            style={styles.fullWidthScrollView}
          >
            <LinearGradient
              colors={['rgba(255,255,255,0.98)', 'rgba(255,255,255,0.95)']}
              style={styles.bankModalContainer}
            >
              <View style={styles.modalHeader}>
                <LinearGradient
                  colors={['#B94EA0', '#764ba2']}
                  style={styles.modalIconContainer}
                >
                  <Icon name="account-balance" size={20} color="white" />
                </LinearGradient>
                <Text style={styles.modalTitle}>Add Bank Details</Text>
              </View>
              
              <ScrollView style={styles.modalFormContainer} showsVerticalScrollIndicator={false}>
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Account Holder Name</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="Enter full name as per bank"
                    value={bankDetails.account_holder_name}
                    onChangeText={(text) => setBankDetails({ ...bankDetails, account_holder_name: text })}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Account Number</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="Enter account number"
                    keyboardType="numeric"
                    maxLength={20}
                    value={bankDetails.account_number}
                    onChangeText={(text) => setBankDetails({ ...bankDetails, account_number: text })}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>IFSC Code</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    maxLength={11}
                    placeholder="Enter IFSC code"
                    value={bankDetails.ifsc_code}
                    onChangeText={(text) => setBankDetails({ ...bankDetails, ifsc_code: text })}
                    placeholderTextColor="#bdc3c7"
                    autoCapitalize="characters"
                  />
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Bank Name</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="Enter bank name"
                    value={bankDetails.bank_name}
                    onChangeText={(text) => setBankDetails({ ...bankDetails, bank_name: text })}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
                
                <View style={styles.inputContainer}>
                  <Text style={styles.inputLabel}>Branch Name</Text>
                  <TextInput
                    style={styles.modalTextInput}
                    placeholder="Enter branch name"
                    value={bankDetails.branch_name}
                    onChangeText={(text) => setBankDetails({ ...bankDetails, branch_name: text })}
                    placeholderTextColor="#bdc3c7"
                  />
                </View>
              </ScrollView>
              
              <View style={styles.modalButtonContainer}>
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={handleSaveBankDetails}
                >
                  <LinearGradient
                    colors={['#B94EA0', '#764ba2']}
                    style={styles.modalButtonGradient}
                  >
                    <Text style={styles.modalButtonText}>Save Details</Text>
                  </LinearGradient>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={styles.modalButton}
                  onPress={() => setShowBankModal(false)}
                >
                  <LinearGradient
                    colors={['#bdc3c7', '#95a5a6']}
                    style={styles.modalButtonGradient}
                  >
                    <Text style={styles.modalButtonText}>Cancel</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </LinearGradient>
          </ScrollView>
        </View>
      </Modal>

      {/* Withdrawal Request History */}
      <View style={styles.historySection}>
        <LinearGradient
          colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
          style={styles.historySectionHeader}
        >
          <Icon name="history" size={20} color="#B94EA0" />
          <Text style={styles.historySectionTitle}>Withdrawal History</Text>
        </LinearGradient>
        
        <ScrollView style={styles.historyScrollView} showsVerticalScrollIndicator={false}>
          {walletHistoryData.length === 0 && (
            <LinearGradient
              colors={['rgba(255,255,255,0.9)', 'rgba(255,255,255,0.8)']}
              style={styles.noHistoryCard}
            >
              <Icon name="info" size={24} color="#B94EA0" />
              <Text style={styles.noHistoryText}>No transaction history available</Text>
            </LinearGradient>
          )}
          
          <FlatList
            data={walletHistoryData}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <LinearGradient
                colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
                style={styles.historyItem}
              >
                <View style={styles.historyItemLeft}>
                  <View style={styles.amountContainer}>
                    <Text style={[styles.amountText, { color: item.invitee ? '#27ae60' : '#e74c3c' }]}>
                      {item.invitee ? '+' : '- '}₹{item.amount}
                    </Text>
                  </View>
                  <Text style={styles.dateText}>{item.date}</Text>
                </View>
                <View style={styles.statusContainer}>
                  <LinearGradient
                    colors={item.invitee ? ['#27ae60', '#2ecc71'] : 
                      (item.status === "COMPLETED" ? ['#27ae60', '#2ecc71'] : 
                       item.status === "PENDING" ? ['#f39c12', '#e67e22'] : ['#e74c3c', '#c0392b'])}
                    style={styles.statusBadge}
                  >
                    <Text style={styles.statusText}>
                      {item.invitee ? 'Referral' : item.status}
                    </Text>
                  </LinearGradient>
                </View>
              </LinearGradient>
            )}
          />
        </ScrollView>
      </View>

      {/* Loading Modal */}
      <Modal transparent={true} animationType="fade" visible={loading}>
        <View style={styles.loadingContainer}>
          <LinearGradient
            colors={['rgba(255,255,255,0.95)', 'rgba(255,255,255,0.9)']}
            style={styles.loadingCard}
          >
            <ActivityIndicator size="large" color="#B94EA0" />
            <Text style={styles.loadingText}>Processing...</Text>
          </LinearGradient>
        </View>
      </Modal>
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
  // Header Styles (from ChangePassword.js)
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
  balanceCard: {
    padding: 25,
    borderRadius: 20,
    marginBottom: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  balanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 15,
  },
  balanceTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#2c3e50',
  },
  walletIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  currencySymbol: {
    fontSize: 24,
    fontWeight: '600',
    color: '#B94EA0',
    marginRight: 5,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#2c3e50',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  currencyCode: {
    fontSize: 16,
    color: '#7f8c8d',
    marginLeft: 8,
    fontWeight: '500',
  },
  actionButton: {
    marginBottom: 20,
    borderRadius: 15,
    elevation: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
  gradientButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 15,
  },
  buttonText: {
    marginLeft: 10,
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bankDetailsCard: {
    padding: 20,
    borderRadius: 20,
    marginBottom: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
  },
  deleteButton: {
    position: 'absolute',
    top: 15,
    right: 15,
    zIndex: 1,
    borderRadius: 20,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
  },
  deleteButtonGradient: {
    width: 35,
    height: 35,
    borderRadius: 17.5,
    justifyContent: 'center',
    alignItems: 'center',
  },
  bankHeaderContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    paddingRight: 50,
  },
  bankIconContainer: {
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
  bankTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#2c3e50',
    flex: 1,
  },
  bankDetailsContainer: {
    marginTop: 10,
  },
  bankDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  bankDetailLabel: {
    fontSize: 15,
    color: '#7f8c8d',
    fontWeight: '500',
    flex: 1,
  },
  bankDetailValue: {
    fontSize: 15,
    color: '#2c3e50',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  historySection: {
    flex: 1,
    marginTop: 10,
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
  historyScrollView: {
    flex: 1,
  },
  noHistoryCard: {
    padding: 30,
    borderRadius: 15,
    alignItems: 'center',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  noHistoryText: {
    fontSize: 16,
    color: '#7f8c8d',
    fontWeight: '500',
    marginTop: 10,
    textAlign: 'center',
  },
  historyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderRadius: 15,
    marginBottom: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 5,
  },
  historyItemLeft: {
    flex: 1,
  },
  amountContainer: {
    marginBottom: 5,
  },
  amountText: {
    fontSize: 18,
    fontWeight: '700',
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  dateText: {
    fontSize: 14,
    color: '#7f8c8d',
    fontWeight: '500',
  },
  statusContainer: {
    alignItems: 'flex-end',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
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
    textTransform: 'uppercase',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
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
  // Modal Styles
  modalOverlay: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'stretch',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    paddingHorizontal: 5,
    paddingVertical: 20,
  },
  modalScrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'stretch',
    paddingHorizontal: 5,
    paddingVertical: 20,
  },
  fullWidthScrollView: {
    width: '100%',
  },
  modalContainer: {
    width: '95%',
    maxWidth: 500,
    borderRadius: 25,
    padding: 25,
  },
  bankModalContainer: {
    width: '100%',
    maxHeight: '85%',
    borderRadius: 25,
    padding: 25,
    marginHorizontal: 'auto',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 25,
    paddingBottom: 15,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0, 0, 0, 0.05)',
  },
  modalIconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 15,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#2c3e50',
    flex: 1,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  modalFormContainer: {
    maxHeight: 350,
    marginBottom: 20,
  },
  inputContainer: {
    marginBottom: 20,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#34495e',
    marginBottom: 8,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  modalTextInput: {
    height: 50,
    borderColor: '#ecf0f1',
    borderWidth: 2,
    paddingHorizontal: 15,
    borderRadius: 12,
    fontSize: 16,
    backgroundColor: '#f8f9fa',
    color: '#2c3e50',
    fontWeight: '500',
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 15,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0, 0, 0, 0.05)',
  },
  modalButton: {
    flex: 1,
    marginHorizontal: 5,
    borderRadius: 15,
  },
  modalButtonGradient: {
    paddingVertical: 12,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalButtonText: {
    color: 'white',
    fontWeight: '600',
    fontSize: 16,
    textShadowColor: 'rgba(0, 0, 0, 0.1)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});

export default Wallet;
