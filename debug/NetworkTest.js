// Network debugging component
import React, { useEffect } from 'react';
import { View, Text, Button } from 'react-native';
import axios from 'axios';

const NetworkTest = () => {
  
  const testPublicAPI = async () => {
    try {
      const response = await axios.get('https://httpbin.org/get');
      console.log('Public API test successful:', response.status);
    } catch (error) {
      console.log('Public API test failed:', error.message);
    }
  };

  const testYourServer = async () => {
    try {
      const response = await axios.get('http://20.220.33.157/', { timeout: 5000 });
      console.log('Your server test successful:', response.status);
    } catch (error) {
      console.log('Your server test failed:', error.message, error.code);
    }
  };

  const testLogin = async () => {
    try {
      const response = await axios.post('http://20.220.33.157/api/login/', {
        username_or_email: 'test@test.com',
        password: 'test123'
      });
      console.log('Login test result:', response.status);
    } catch (error) {
      console.log('Login test failed:', error.message, error.code);
    }
  };

  return (
    <View style={{ padding: 20 }}>
      <Text>Network Debug Tests</Text>
      <Button title="Test Public API" onPress={testPublicAPI} />
      <Button title="Test Your Server" onPress={testYourServer} />
      <Button title="Test Login Endpoint" onPress={testLogin} />
    </View>
  );
};

export default NetworkTest;