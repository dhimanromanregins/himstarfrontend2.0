import { GoogleSignin, statusCodes } from '@react-native-google-signin/google-signin';
import { ToastAndroid } from 'react-native';

export const debugGoogleSignInConfiguration = () => {
  console.log('=== Google Sign-In Configuration Debug ===');
  console.log('Current webClientId in App.js: 528751908224-u4d7cuelmvmfsbv6qtsvlhki5ijccqgd.apps.googleusercontent.com');
  console.log('Expected package name: com.himstar');
  console.log('\nTo fix DEVELOPER_ERROR (code 10):');
  console.log('1. Go to Google Cloud Console: https://console.cloud.google.com');
  console.log('2. Select your project');
  console.log('3. Go to APIs & Services > Credentials');
  console.log('4. Find your Android OAuth 2.0 client');
  console.log('5. Verify package name is: com.himstar');
  console.log('6. Get your debug SHA-1 fingerprint by running:');
  console.log('   cd android && ./gradlew signingReport');
  console.log('7. Add the SHA-1 fingerprint to your OAuth client');
  console.log('8. Make sure to use the Android Client ID (not Web Client ID)');
  console.log('\nAlternatively, check if google-services.json file is missing in android/app/');
};

export const debugGoogleSignIn = async () => {
  console.log('=== Google Sign-In Debug Information ===');
  
  try {
    // Check if GoogleSignin object exists and has required methods
    console.log('GoogleSignin object exists:', !!GoogleSignin);
    console.log('Available methods:', Object.keys(GoogleSignin));
    
    // Check configuration
    console.log('GoogleSignin.configure exists:', typeof GoogleSignin.configure === 'function');
    
    // Try basic methods with error handling
    let isSignedIn = false;
    try {
      if (typeof GoogleSignin.isSignedIn === 'function') {
        isSignedIn = await GoogleSignin.isSignedIn();
        console.log('Is already signed in:', isSignedIn);
      } else {
        console.log('isSignedIn method not available');
      }
    } catch (error) {
      console.log('isSignedIn error:', error.message);
    }
    
    // Check Play Services with error handling
    let hasPlayServices = false;
    try {
      if (typeof GoogleSignin.hasPlayServices === 'function') {
        hasPlayServices = await GoogleSignin.hasPlayServices({ 
          showPlayServicesUpdateDialog: false // Don't show dialog during debug
        });
        console.log('Has Play Services:', hasPlayServices);
      } else {
        console.log('hasPlayServices method not available');
      }
    } catch (error) {
      console.log('hasPlayServices error:', error.message);
    }
    
    // Get current user if signed in
    if (isSignedIn) {
      try {
        if (typeof GoogleSignin.getCurrentUser === 'function') {
          const currentUser = await GoogleSignin.getCurrentUser();
          console.log('Current user email:', currentUser?.user?.email);
        } else {
          console.log('getCurrentUser method not available');
        }
      } catch (error) {
        console.log('getCurrentUser error:', error.message);
      }
    }
    
    return {
      configured: typeof GoogleSignin.configure === 'function',
      signedIn: isSignedIn,
      hasPlayServices: hasPlayServices,
      methodsAvailable: {
        configure: typeof GoogleSignin.configure === 'function',
        signIn: typeof GoogleSignin.signIn === 'function',
        signOut: typeof GoogleSignin.signOut === 'function',
        isSignedIn: typeof GoogleSignin.isSignedIn === 'function',
        hasPlayServices: typeof GoogleSignin.hasPlayServices === 'function'
      }
    };
    
  } catch (error) {
    console.error('Debug error:', error);
    return null;
  }
};

export const getGoogleSignInErrorMessage = (error) => {
  console.error('Google Sign-In Error Details:', {
    message: error.message,
    code: error.code,
    name: error.name
  });

  // Use statusCodes if available
  const errorMap = {};
  if (statusCodes) {
    errorMap[statusCodes.SIGN_IN_CANCELLED] = 'Sign-in was cancelled. Please try again.';
    errorMap[statusCodes.IN_PROGRESS] = 'Sign-in already in progress. Please wait.';
    errorMap[statusCodes.PLAY_SERVICES_NOT_AVAILABLE] = 'Google Play Services not available.';
  }
  
  // Fallback error codes with specific DEVELOPER_ERROR handling
  const fallbackErrorMap = {
    '12501': 'Sign-in was cancelled. Please try again.',
    '12502': 'Sign-in was cancelled. Please try again.',
    '7': 'Network error. Please check your internet connection.',
    '8': 'Internal error. Please try again.',
    '10': 'Developer Configuration Error: This usually means:\n• SHA-1 fingerprint mismatch in Google Cloud Console\n• Package name mismatch\n• Incorrect Client ID configuration\n\nPlease contact the developer to fix the Google Sign-In configuration.',
    '12500': 'Sign-in currently in progress. Please wait.',
    '16': 'Network timeout. Please try again.',
  };

  // Check for specific error patterns
  if (error.code && (errorMap[error.code] || fallbackErrorMap[error.code])) {
    return errorMap[error.code] || fallbackErrorMap[error.code];
  }

  if (error.message) {
    const message = error.message.toLowerCase();
    
    if (message.includes('developer_error')) {
      return 'Google Sign-In Configuration Error:\n\nThis is a setup issue that needs to be fixed:\n• Check SHA-1 fingerprint in Google Cloud Console\n• Verify package name matches your app\n• Ensure correct Client ID is being used\n\nPlease contact support for configuration assistance.';
    }
    if (message.includes('network')) {
      return 'Network error. Please check your internet connection.';
    }
    if (message.includes('cancelled') || message.includes('cancel')) {
      return 'Sign-in was cancelled. Please try again.';
    }
    if (message.includes('play services')) {
      return 'Google Play Services issue. Please update or install Google Play Services.';
    }
    if (message.includes('invalid_client')) {
      return 'Invalid Client ID configuration. Please contact support.';
    }
    if (message.includes('timeout')) {
      return 'Request timed out. Please try again.';
    }
    if (message.includes('not a function')) {
      return 'Google Sign-In library issue. Please restart the app.';
    }
    
    // Return the actual message if it's user-friendly
    if (message.length < 100 && !message.includes('stack') && !message.includes('error:')) {
      return error.message;
    }
  }

  return 'Something went wrong with Google Sign-In. Please try again.';
};