# Google Sign-In Configuration Fix

## Problem
Getting "DEVELOPER_ERROR" (code 10) when trying to sign in with Google.

## Root Cause
SHA-1 fingerprint mismatch between your app's keystore and Google Cloud Console configuration.

## Your Current Configuration
- **Package Name**: com.himstar
- **Web Client ID**: 528751908224-u4d7cuelmvmfsbv6qtsvlhki5ijccqgd.apps.googleusercontent.com
- **App SHA-1 (custom keystore)**: B7:42:1D:D8:52:F8:E6:C8:06:03:0A:A7:B1:C4:FF:8B:15:8D:F1:8A
- **Default debug SHA-1**: AB:88:B5:A9:55:40:46:8B:18:49:32:19:F8:5A:4E:FD:0F:8B:84:EF

## Fix Steps

### Option 1: Update Google Cloud Console (Recommended)
1. Go to: https://console.cloud.google.com
2. Select your project
3. Navigate to: APIs & Services → Credentials
4. Find your Android OAuth 2.0 client
5. Add both SHA-1 fingerprints:
   - B7:42:1D:D8:52:F8:E6:C8:06:03:0A:A7:B1:C4:FF:8B:15:8D:F1:8A
   - AB:88:B5:A9:55:40:46:8B:18:49:32:19:F8:5A:4E:FD:0F:8B:84:EF
6. Verify package name is: com.himstar
7. Save changes

### Option 2: Use Android Client ID
1. In Google Cloud Console, copy the Android OAuth 2.0 client ID
2. Replace the webClientId in App.js with the Android client ID

### Option 3: Add google-services.json
1. Download google-services.json from Firebase Console
2. Place it in: android/app/google-services.json
3. This ensures automatic configuration

## Testing
After making changes in Google Cloud Console:
1. Wait 5-10 minutes for changes to propagate
2. Restart your app completely
3. Try Google Sign-In again

## Important Notes
- Changes in Google Cloud Console can take up to 10 minutes to take effect
- Make sure you're editing the correct project in Google Cloud Console
- Both debug and release variants should have their SHA-1 fingerprints added