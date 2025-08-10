import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useAuth } from '../context/AuthContext';
import RootNavigator from '../navigation/RootNavigator';
import AuthenticationScreen from '../screens/AuthenticationScreen';
import LoadingScreen from '../screens/LoadingScreen';

const AppContent: React.FC = () => {
  const { isAuthenticated, isAuthRequired, isLoading, authenticate } = useAuth();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isAuthRequired && !isAuthenticated) {
    return (
      <AuthenticationScreen
        onAuthenticated={authenticate}
        onCancel={() => {
          // Handle cancel - could exit app or show limited functionality
          console.log('Authentication cancelled');
        }}
      />
    );
  }

  return <RootNavigator />;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});

export default AppContent;
