@echo off
echo Getting SHA-1 fingerprint for Google Sign-In configuration...
echo.
cd /d "%~dp0..\android"
echo Current directory: %CD%
echo.
echo Running gradlew signingReport...
echo.
gradlew.bat signingReport
echo.
echo Look for the SHA1 value in the debug variant above.
echo Copy this SHA1 value to your Google Cloud Console OAuth 2.0 client.
echo.
pause