import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Dimensions,
  Vibration,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

interface PinInputProps {
  title: string;
  subtitle?: string;
  onComplete: (pin: string) => void;
  onCancel?: () => void;
  maxAttempts?: number;
  currentAttempts?: number;
  lockoutTimeRemaining?: number;
  showCancel?: boolean;
}

const { width: screenWidth } = Dimensions.get('window');

const PinInput: React.FC<PinInputProps> = ({
  title,
  subtitle,
  onComplete,
  onCancel,
  maxAttempts = 5,
  currentAttempts = 0,
  lockoutTimeRemaining = 0,
  showCancel = false,
}) => {
  const [pin, setPin] = useState('');
  const [shake, setShake] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(Math.ceil(lockoutTimeRemaining / 1000));

  // Countdown for lockout
  useEffect(() => {
    if (lockoutSeconds > 0) {
      const timer = setTimeout(() => {
        setLockoutSeconds(prev => Math.max(0, prev - 1));
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [lockoutSeconds]);

  const triggerShake = () => {
    setShake(true);
    if (Platform.OS === 'ios') {
      Vibration.vibrate([0, 100, 50, 100]);
    } else {
      Vibration.vibrate(100);
    }
    setTimeout(() => setShake(false), 500);
  };

  const handleNumberPress = (number: string) => {
    if (pin.length < 6 && lockoutSeconds === 0) {
      const newPin = pin + number;
      setPin(newPin);
      
      if (newPin.length === 6) {
        setTimeout(() => {
          onComplete(newPin);
          setPin('');
        }, 100);
      }
    }
  };

  const handleDelete = () => {
    if (pin.length > 0) {
      setPin(pin.slice(0, -1));
    }
  };

  const clearPin = () => {
    setPin('');
    triggerShake();
  };

  const renderPinDots = () => {
    return (
      <View style={styles.pinDotsContainer}>
        {[...Array(6)].map((_, index) => (
          <View
            key={index}
            style={[
              styles.pinDot,
              {
                backgroundColor: index < pin.length ? '#FFFFFF' : 'transparent',
                borderColor: index < pin.length ? '#FFFFFF' : '#666666',
              }
            ]}
          />
        ))}
      </View>
    );
  };

  const renderKeypadButton = (number: string, special: 'delete' | 'cancel' | null = null) => {
    const isDisabled = lockoutSeconds > 0;
    
    return (
      <TouchableOpacity
        key={number}
        style={[styles.keypadButton, isDisabled && styles.keypadButtonDisabled]}
        onPress={() => {
          if (special === 'delete') {
            handleDelete();
          } else if (special === 'cancel' && onCancel) {
            onCancel();
          } else if (!special) {
            handleNumberPress(number);
          }
        }}
        disabled={isDisabled && special !== 'cancel'}
        activeOpacity={0.7}
      >
        <LinearGradient
          colors={isDisabled ? ['#333333', '#222222'] : ['#1F2937', '#111827']}
          style={styles.keypadButtonGradient}
        >
          {special === 'delete' ? (
            <Ionicons name="backspace" size={24} color={isDisabled ? '#666666' : '#FFFFFF'} />
          ) : special === 'cancel' ? (
            <Text style={[styles.keypadButtonText, { fontSize: 14 }]}>Cancel</Text>
          ) : (
            <Text style={[styles.keypadButtonText, isDisabled && { color: '#666666' }]}>
              {number}
            </Text>
          )}
        </LinearGradient>
      </TouchableOpacity>
    );
  };

  const formatLockoutTime = (seconds: number): string => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  return (
    <View style={styles.container}>
      <LinearGradient colors={['#000000', '#111111']} style={styles.gradient}>
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.title}>{title}</Text>
          {subtitle && <Text style={styles.subtitle}>{subtitle}</Text>}
          
          {lockoutSeconds > 0 && (
            <View style={styles.lockoutContainer}>
              <Ionicons name="lock-closed" size={24} color="#EF4444" />
              <Text style={styles.lockoutText}>
                Too many failed attempts. Try again in {formatLockoutTime(lockoutSeconds)}
              </Text>
            </View>
          )}
          
          {maxAttempts > 0 && currentAttempts > 0 && lockoutSeconds === 0 && (
            <Text style={styles.attemptsText}>
              {maxAttempts - currentAttempts} attempts remaining
            </Text>
          )}
        </View>

        {/* PIN Dots */}
        <View style={[styles.pinSection, shake && styles.shakeAnimation]}>
          {renderPinDots()}
        </View>

        {/* Keypad */}
        <View style={styles.keypad}>
          <View style={styles.keypadRow}>
            {['1', '2', '3'].map(num => renderKeypadButton(num))}
          </View>
          <View style={styles.keypadRow}>
            {['4', '5', '6'].map(num => renderKeypadButton(num))}
          </View>
          <View style={styles.keypadRow}>
            {['7', '8', '9'].map(num => renderKeypadButton(num))}
          </View>
          <View style={styles.keypadRow}>
            {showCancel && renderKeypadButton('cancel', 'cancel')}
            {!showCancel && <View style={styles.keypadButton} />}
            {renderKeypadButton('0')}
            {renderKeypadButton('delete', 'delete')}
          </View>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#000000',
  },
  gradient: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 80,
    paddingHorizontal: 32,
    marginBottom: 40,
  },
  title: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#9CA3AF',
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 22,
  },
  lockoutContainer: {
    alignItems: 'center',
    marginTop: 20,
    padding: 16,
    backgroundColor: 'rgba(239, 68, 68, 0.1)',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(239, 68, 68, 0.3)',
  },
  lockoutText: {
    color: '#EF4444',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
  attemptsText: {
    color: '#F59E0B',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 16,
  },
  pinSection: {
    alignItems: 'center',
    marginBottom: 60,
  },
  pinDotsContainer: {
    flexDirection: 'row',
    gap: 16,
  },
  pinDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 2,
  },
  keypad: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  keypadRow: {
    flexDirection: 'row',
    gap: 32,
    marginBottom: 24,
  },
  keypadButton: {
    width: 70,
    height: 70,
  },
  keypadButtonDisabled: {
    opacity: 0.5,
  },
  keypadButtonGradient: {
    width: 70,
    height: 70,
    borderRadius: 35,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  keypadButtonText: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '500',
  },
  shakeAnimation: {
    // Animation would be handled by a library like react-native-reanimated
  },
});

export default PinInput;
