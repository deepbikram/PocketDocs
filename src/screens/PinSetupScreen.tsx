import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
  StatusBar,
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import PinInput from '../components/PinInput';
import SettingsService from '../services/SettingsService';

const PinSetupScreen: React.FC = () => {
  const navigation = useNavigation();
  const { checkAuthRequirement } = useAuth();
  const [step, setStep] = useState<'create' | 'confirm'>('create');
  const [originalPin, setOriginalPin] = useState('');
  
  const settingsService = SettingsService.getInstance();

  const handlePinComplete = async (pin: string) => {
    if (step === 'create') {
      setOriginalPin(pin);
      setStep('confirm');
    } else {
      // Confirm step
      if (pin === originalPin) {
        try {
          await settingsService.setPinSecurity(pin);
          await checkAuthRequirement(); // Refresh auth requirements
          Alert.alert(
            'PIN Setup Complete',
            'Your 6-digit PIN has been set successfully. Your app is now secured with PIN authentication.',
            [
              {
                text: 'OK',
                onPress: () => navigation.goBack(),
              },
            ]
          );
        } catch (error) {
          console.error('Failed to set PIN:', error);
          Alert.alert('Error', 'Failed to set PIN. Please try again.');
          setStep('create');
          setOriginalPin('');
        }
      } else {
        Alert.alert(
          'PINs Don\'t Match',
          'The PINs you entered don\'t match. Please try again.',
          [
            {
              text: 'OK',
              onPress: () => {
                setStep('create');
                setOriginalPin('');
              },
            },
          ]
        );
      }
    }
  };

  const handleCancel = () => {
    Alert.alert(
      'Cancel PIN Setup',
      'Are you sure you want to cancel PIN setup?',
      [
        { text: 'Continue Setup', style: 'cancel' },
        {
          text: 'Cancel',
          style: 'destructive',
          onPress: () => navigation.goBack(),
        },
      ]
    );
  };

  const getTitle = (): string => {
    return step === 'create' ? 'Create Your PIN' : 'Confirm Your PIN';
  };

  const getSubtitle = (): string => {
    return step === 'create' 
      ? 'Choose a 6-digit PIN to secure your documents'
      : 'Enter your PIN again to confirm';
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" />
      <PinInput
        title={getTitle()}
        subtitle={getSubtitle()}
        onComplete={handlePinComplete}
        onCancel={handleCancel}
        showCancel={true}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
});

export default PinSetupScreen;
