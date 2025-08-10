import React from 'react';
import { View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AuthProvider } from './src/context/AuthContext';
import AppContent from './src/components/AppContent';

export default function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <View style={{ flex: 1, backgroundColor: '#000000' }}>
        <AuthProvider>
          <NavigationContainer>
            <AppContent />
            <StatusBar style="light" backgroundColor="#000000" translucent={true} />
          </NavigationContainer>
        </AuthProvider>
      </View>
    </GestureHandlerRootView>
  );
}
