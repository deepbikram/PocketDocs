import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  Alert,
  StatusBar,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as LocalAuthentication from 'expo-local-authentication';
import { LinearGradient } from 'expo-linear-gradient';
import PinInput from '../components/PinInput';
import SettingsService from '../services/SettingsService';

interface AuthenticationScreenProps {
  onAuthenticated: () => void;
  onCancel?: () => void;
}

const AuthenticationScreen: React.FC<AuthenticationScreenProps> = ({
  onAuthenticated,
  onCancel,
}) => {
  const [authMethod, setAuthMethod] = useState<'biometric' | 'pin' | 'choose'>('choose');
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [pinRequired, setPinRequired] = useState(false);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lockoutTime, setLockoutTime] = useState(0);
  const [biometricType, setBiometricType] = useState<string>('');

  const settingsService = SettingsService.getInstance();

  useEffect(() => {
    initializeAuth();
  }, []);

  const initializeAuth = async () => {
    try {
      const [
        biometricHardware,
        biometricTypes,
        appSettings,
        securitySettings,
        remainingLockout
      ] = await Promise.all([
        LocalAuthentication.hasHardwareAsync(),
        LocalAuthentication.supportedAuthenticationTypesAsync(),
        settingsService.getSettings(),
        settingsService.getSecuritySettings(),
        settingsService.getRemainingLockoutTime(),
      ]);

      setBiometricAvailable(biometricHardware);
      setBiometricEnabled(appSettings.biometricEnabled);
      setPinRequired(securitySettings.requirePin);
      setFailedAttempts(securitySettings.failedAttempts);
      setLockoutTime(remainingLockout);

      // Determine biometric type
      if (biometricTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
        setBiometricType('Face ID');
      } else if (biometricTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
        setBiometricType('Touch ID');
      } else {
        setBiometricType('Biometric');
      }

      // Auto-select authentication method
      if (biometricHardware && appSettings.biometricEnabled && remainingLockout === 0) {
        setAuthMethod('biometric');
        setTimeout(() => {
          attemptBiometricAuth();
        }, 500);
      } else if (securitySettings.requirePin) {
        setAuthMethod('pin');
      }
    } catch (error) {
      console.error('Failed to initialize authentication:', error);
      if (onCancel) onCancel();
    }
  };

  const attemptBiometricAuth = async () => {
    try {
      const result = await LocalAuthentication.authenticateAsync({
        promptMessage: 'Authenticate to access your documents',
        fallbackLabel: pinRequired ? 'Use PIN' : 'Cancel',
        cancelLabel: 'Cancel',
      });

      if (result.success) {
        // Record successful authentication
        await settingsService.recordSuccessfulAuth();
        onAuthenticated();
      } else if (result.error === 'user_fallback' && pinRequired) {
        setAuthMethod('pin');
      } else if (onCancel) {
        onCancel();
      }
    } catch (error) {
      console.error('Biometric authentication failed:', error);
      if (pinRequired) {
        setAuthMethod('pin');
      } else if (onCancel) {
        onCancel();
      }
    }
  };

  const handlePinComplete = async (pin: string) => {
    try {
      const isValid = await settingsService.verifyPin(pin);
      
      if (isValid) {
        onAuthenticated();
      } else {
        // Update failed attempts
        const securitySettings = await settingsService.getSecuritySettings();
        setFailedAttempts(securitySettings.failedAttempts);
        
        const remainingLockout = await settingsService.getRemainingLockoutTime();
        setLockoutTime(remainingLockout);
        
        Alert.alert('Incorrect PIN', 'Please try again.');
      }
    } catch (error: any) {
      Alert.alert('Authentication Failed', error.message || 'Please try again.');
      
      // Refresh lockout status
      const remainingLockout = await settingsService.getRemainingLockoutTime();
      setLockoutTime(remainingLockout);
    }
  };

  const renderChooseMethod = () => {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#000000', '#111111']} style={styles.gradient}>
          <View style={styles.header}>
            <Ionicons name="shield-checkmark" size={80} color="#10B981" />
            <Text style={styles.title}>Unlock Pocket Docs</Text>
            <Text style={styles.subtitle}>Choose your authentication method</Text>
          </View>

          <View style={styles.methodsContainer}>
            {biometricAvailable && biometricEnabled && lockoutTime === 0 && (
              <TouchableOpacity
                style={styles.methodButton}
                onPress={attemptBiometricAuth}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#1F2937', '#111827']}
                  style={styles.methodButtonGradient}
                >
                  <Ionicons 
                    name={biometricType === 'Face ID' ? 'scan' : 'finger-print-outline'} 
                    size={32} 
                    color="#10B981" 
                  />
                  <Text style={styles.methodButtonText}>Use {biometricType}</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}

            {pinRequired && (
              <TouchableOpacity
                style={styles.methodButton}
                onPress={() => setAuthMethod('pin')}
                activeOpacity={0.8}
              >
                <LinearGradient
                  colors={['#1F2937', '#111827']}
                  style={styles.methodButtonGradient}
                >
                  <Ionicons name="keypad" size={32} color="#10B981" />
                  <Text style={styles.methodButtonText}>Use PIN</Text>
                </LinearGradient>
              </TouchableOpacity>
            )}
          </View>

          {onCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  };

  const renderBiometricPrompt = () => {
    return (
      <View style={styles.container}>
        <LinearGradient colors={['#000000', '#111111']} style={styles.gradient}>
          <View style={styles.header}>
            <Ionicons 
              name={biometricType === 'Face ID' ? 'scan' : 'finger-print-outline'} 
              size={80} 
              color="#10B981" 
            />
            <Text style={styles.title}>Authenticate with {biometricType}</Text>
            <Text style={styles.subtitle}>Place your {biometricType === 'Face ID' ? 'face in view' : 'finger on the sensor'}</Text>
          </View>

          <View style={styles.methodsContainer}>
            <TouchableOpacity
              style={styles.methodButton}
              onPress={attemptBiometricAuth}
              activeOpacity={0.8}
            >
              <LinearGradient
                colors={['#1F2937', '#111827']}
                style={styles.methodButtonGradient}
              >
                <Text style={styles.methodButtonText}>Try Again</Text>
              </LinearGradient>
            </TouchableOpacity>

            {pinRequired && (
              <TouchableOpacity
                style={styles.secondaryButton}
                onPress={() => setAuthMethod('pin')}
              >
                <Text style={styles.secondaryButtonText}>Use PIN Instead</Text>
              </TouchableOpacity>
            )}
          </View>

          {onCancel && (
            <TouchableOpacity style={styles.cancelButton} onPress={onCancel}>
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </TouchableOpacity>
          )}
        </LinearGradient>
      </View>
    );
  };

  if (authMethod === 'pin') {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" />
        <PinInput
          title="Enter Your PIN"
          subtitle="Enter your 6-digit PIN to unlock your documents"
          onComplete={handlePinComplete}
          onCancel={onCancel}
          maxAttempts={5}
          currentAttempts={failedAttempts}
          lockoutTimeRemaining={lockoutTime}
          showCancel={!!onCancel}
        />
      </SafeAreaView>
    );
  }

  if (authMethod === 'biometric') {
    return renderBiometricPrompt();
  }

  return renderChooseMethod();
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  gradient: {
    flex: 1,
    justifyContent: 'center',
  },
  header: {
    alignItems: 'center',
    paddingHorizontal: 32,
    marginBottom: 60,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 24,
    marginBottom: 8,
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  methodsContainer: {
    paddingHorizontal: 32,
    gap: 16,
  },
  methodButton: {
    height: 60,
  },
  methodButtonGradient: {
    height: 60,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#374151',
    gap: 12,
  },
  methodButtonText: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '500',
  },
  secondaryButton: {
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  secondaryButtonText: {
    color: '#10B981',
    fontSize: 16,
    fontWeight: '500',
  },
  cancelButton: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    marginTop: 40,
  },
  cancelButtonText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
  },
});

export default AuthenticationScreen;
