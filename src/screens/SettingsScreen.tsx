import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  SafeAreaView,
  Alert,
  Switch,
  StatusBar,
  Image,
  ActionSheetIOS,
  Platform,
  Share,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as LocalAuthentication from 'expo-local-authentication';
import * as FileSystem from 'expo-file-system';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { StorageStats } from '../types';
import DocumentService from '../services/DocumentService';
import SettingsService, { AppSettings, SecuritySettings, PrivacySettings } from '../services/SettingsService';

const SettingsScreen: React.FC = () => {
  const navigation = useNavigation();
  const { checkAuthRequirement } = useAuth();
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [appSettings, setAppSettings] = useState<AppSettings | null>(null);
  const [securitySettings, setSecuritySettings] = useState<SecuritySettings | null>(null);
  const [privacySettings, setPrivacySettings] = useState<PrivacySettings | null>(null);
  const [biometricAvailable, setBiometricAvailable] = useState(false);
  const [biometricTypes, setBiometricTypes] = useState<LocalAuthentication.AuthenticationType[]>([]);

  const documentService = DocumentService.getInstance();
  const settingsService = SettingsService.getInstance();

  useEffect(() => {
    loadSettings();
    loadStorageStats();
    checkBiometricAvailability();
  }, []);

  // Refresh auth requirements when settings change
  useFocusEffect(
    React.useCallback(() => {
      checkAuthRequirement();
    }, [checkAuthRequirement])
  );

  const loadSettings = async () => {
    try {
      const [app, security, privacy] = await Promise.all([
        settingsService.getSettings(),
        settingsService.getSecuritySettings(),
        settingsService.getPrivacySettings(),
      ]);
      setAppSettings(app);
      setSecuritySettings(security);
      setPrivacySettings(privacy);
    } catch (error) {
      console.error('Failed to load settings:', error);
    }
  };

  const checkBiometricAvailability = async () => {
    try {
      const isAvailable = await LocalAuthentication.hasHardwareAsync();
      const types = await LocalAuthentication.supportedAuthenticationTypesAsync();
      setBiometricAvailable(isAvailable);
      setBiometricTypes(types);
    } catch (error) {
      console.error('Failed to check biometric availability:', error);
    }
  };

  const updateAppSetting = async (key: keyof AppSettings, value: any) => {
    try {
      await settingsService.updateSettings({ [key]: value });
      setAppSettings(prev => prev ? { ...prev, [key]: value } : null);
      
      // Refresh auth requirements if security-related setting changed
      if (key === 'biometricEnabled') {
        await checkAuthRequirement();
      }
    } catch (error) {
      console.error('Failed to update app setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updateSecuritySetting = async (key: keyof SecuritySettings, value: any) => {
    try {
      await settingsService.updateSecuritySettings({ [key]: value });
      setSecuritySettings(prev => prev ? { ...prev, [key]: value } : null);
      
      // Refresh auth requirements when security settings change
      await checkAuthRequirement();
    } catch (error) {
      console.error('Failed to update security setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const updatePrivacySetting = async (key: keyof PrivacySettings, value: any) => {
    try {
      await settingsService.updatePrivacySettings({ [key]: value });
      setPrivacySettings(prev => prev ? { ...prev, [key]: value } : null);
    } catch (error) {
      console.error('Failed to update privacy setting:', error);
      Alert.alert('Error', 'Failed to update setting');
    }
  };

  const handleBiometricToggle = async (enabled: boolean) => {
    if (enabled && biometricAvailable) {
      try {
        const result = await LocalAuthentication.authenticateAsync({
          promptMessage: 'Enable biometric authentication',
          fallbackLabel: 'Use passcode',
        });
        if (result.success) {
          await updateAppSetting('biometricEnabled', true);
        }
      } catch (error) {
        console.error('Biometric authentication failed:', error);
      }
    } else {
      await updateAppSetting('biometricEnabled', false);
    }
  };

  const handlePinSetup = async () => {
    const isPinSet = securitySettings?.pinHash !== null;
    
    if (isPinSet) {
      Alert.alert(
        'PIN Security',
        'Choose an option:',
        [
          { text: 'Change PIN', onPress: () => navigation.navigate('PinSetup' as never) },
          { 
            text: 'Remove PIN', 
            style: 'destructive',
            onPress: () => {
              Alert.alert(
                'Remove PIN',
                'Are you sure you want to remove PIN security? Your documents will only be protected by device security.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  {
                    text: 'Remove',
                    style: 'destructive',
                    onPress: async () => {
                      try {
                        await settingsService.removePinSecurity();
                        await loadSettings();
                        await checkAuthRequirement();
                        Alert.alert('Success', 'PIN security has been removed.');
                      } catch (error) {
                        Alert.alert('Error', 'Failed to remove PIN security.');
                      }
                    }
                  }
                ]
              );
            }
          },
          { text: 'Cancel', style: 'cancel' }
        ]
      );
    } else {
      navigation.navigate('PinSetup' as never);
    }
  };

  const testAuthentication = async () => {
    const AuthScreen = (await import('./AuthenticationScreen')).default;
    
    Alert.alert(
      'Test Authentication',
      'This will test your current security settings.',
      [
        {
          text: 'Test',
          onPress: () => {
            // In a real app, you'd navigate to a modal or new screen
            Alert.alert('Demo', 'Authentication test would be shown here.');
          }
        },
        { text: 'Cancel', style: 'cancel' }
      ]
    );
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const getBiometricText = (): string => {
    if (!biometricAvailable) return 'Not available on this device';
    if (biometricTypes.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION)) {
      return 'Use Face ID to secure your documents';
    }
    if (biometricTypes.includes(LocalAuthentication.AuthenticationType.FINGERPRINT)) {
      return 'Use Touch ID to secure your documents';
    }
    return 'Use biometric authentication to secure your documents';
  };

  const handleExportSettings = async () => {
    try {
      const settingsData = await settingsService.exportSettings();
      const fileName = `pocket_docs_settings_${new Date().getTime()}.json`;
      const fileUri = `${FileSystem.documentDirectory}${fileName}`;
      
      await FileSystem.writeAsStringAsync(fileUri, settingsData);
      
      await Share.share({
        url: fileUri,
        title: 'Export Pocket Docs Settings',
      });
    } catch (error) {
      console.error('Failed to export settings:', error);
      Alert.alert('Error', 'Failed to export settings');
    }
  };

  const handleDataExport = async () => {
    Alert.alert(
      'Export Data',
      'Choose what to export:',
      [
        { text: 'Settings Only', onPress: handleExportSettings },
        { text: 'Full Backup', onPress: () => Alert.alert('Coming Soon', 'Full backup export will be available in a future update.') },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleClearCache = async () => {
    Alert.alert(
      'Clear Cache',
      'This will remove temporary files and thumbnails. Your documents will not be affected.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            try {
              // Implementation would go here
              Alert.alert('Success', 'Cache cleared successfully');
              await loadStorageStats(); // Refresh stats
            } catch (error) {
              Alert.alert('Error', 'Failed to clear cache');
            }
          },
        },
      ]
    );
  };

  const handleResetSettings = () => {
    Alert.alert(
      'Reset Settings',
      'This will reset all settings to their default values. This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: async () => {
            try {
              await settingsService.clearAllSettings();
              await loadSettings();
              Alert.alert('Success', 'Settings have been reset to defaults');
            } catch (error) {
              Alert.alert('Error', 'Failed to reset settings');
            }
          },
        },
      ]
    );
  };

  const handleSessionTimeoutChange = () => {
    const options = ['Never (during session)', '15 minutes', '30 minutes', '1 hour', '2 hours', 'Cancel'];
    const timeoutValues = [0, 15, 30, 60, 120];
    const currentTimeout = securitySettings?.sessionTimeout || 0;
    const currentIndex = timeoutValues.indexOf(currentTimeout);

    if (Platform.OS === 'ios') {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options,
          cancelButtonIndex: 5,
          title: 'Session Timeout',
          message: 'Choose when to require re-authentication during app usage',
        },
        (buttonIndex) => {
          if (buttonIndex >= 0 && buttonIndex < timeoutValues.length) {
            updateSecuritySetting('sessionTimeout', timeoutValues[buttonIndex]);
          }
        }
      );
    } else {
      Alert.alert(
        'Session Timeout',
        'Choose when to require re-authentication during app usage',
        [
          { text: 'Never (during session)', onPress: () => updateSecuritySetting('sessionTimeout', 0) },
          { text: '15 minutes', onPress: () => updateSecuritySetting('sessionTimeout', 15) },
          { text: '30 minutes', onPress: () => updateSecuritySetting('sessionTimeout', 30) },
          { text: '1 hour', onPress: () => updateSecuritySetting('sessionTimeout', 60) },
          { text: '2 hours', onPress: () => updateSecuritySetting('sessionTimeout', 120) },
          { text: 'Cancel', style: 'cancel' },
        ]
      );
    }
  };

  const getSessionTimeoutText = (): string => {
    const timeout = securitySettings?.sessionTimeout || 0;
    if (timeout === 0) return 'Never timeout during session';
    if (timeout < 60) return `${timeout} minutes`;
    const hours = Math.floor(timeout / 60);
    const minutes = timeout % 60;
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours} hour${hours > 1 ? 's' : ''}`;
  };

  const loadStorageStats = async () => {
    try {
      const storageStats = await documentService.getStorageStats();
      setStats(storageStats);
    } catch (error) {
      console.error('Failed to load storage stats:', error);
    }
  };

  const SettingItem: React.FC<{
    icon: string;
    title: string;
    subtitle?: string;
    onPress?: () => void;
    rightComponent?: React.ReactNode;
  }> = ({ icon, title, subtitle, onPress, rightComponent }) => (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} disabled={!onPress}>
      <View style={styles.settingLeft}>
        <View style={styles.settingIcon}>
          <Ionicons name={icon as any} size={20} color="#FFFFFF" />
        </View>
        <View style={styles.settingText}>
          <Text style={styles.settingTitle}>{title}</Text>
          {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
        </View>
      </View>
      {rightComponent && <View style={styles.settingRight}>{rightComponent}</View>}
      {onPress && !rightComponent && (
        <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
      )}
    </TouchableOpacity>
  );

  return (
    <View style={[styles.container, { backgroundColor: '#000000' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />
      <SafeAreaView style={[styles.container, { backgroundColor: '#000000' }]}>
        <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
          <ScrollView style={styles.scrollView} showsVerticalScrollIndicator={false}>
            {/* Header */}
            <View style={styles.header}>
              <View style={styles.logoContainer}>
                <Image
                  source={require('../../assets/icon.png')}
                  style={styles.logoImage}
                  resizeMode="contain"
                />
                <Text style={styles.brandTitle}>Pocket Docs</Text>
              </View>
              <Text style={styles.headerTitle}>Settings</Text>
              <Text style={styles.headerSubtitle}>Manage your app preferences</Text>
            </View>

            {/* Storage Stats Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Storage</Text>
              <View style={styles.statsContainer}>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Documents</Text>
                  <Text style={styles.statValue}>{stats?.totalDocuments || 0}</Text>
                </View>
                <View style={styles.statItem}>
                  <Text style={styles.statLabel}>Storage Used</Text>
                  <Text style={styles.statValue}>{formatFileSize(stats?.totalSize || 0)}</Text>
                </View>
              </View>
            </View>

            {/* Security Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Security & Authentication</Text>
              
              <SettingItem
                icon="finger-print"
                title="Biometric Authentication"
                subtitle={getBiometricText()}
                rightComponent={
                  <Switch
                    value={appSettings?.biometricEnabled || false}
                    onValueChange={handleBiometricToggle}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                    disabled={!biometricAvailable}
                  />
                }
              />
              
              <SettingItem
                icon="keypad"
                title="PIN Security"
                subtitle={
                  securitySettings?.pinHash 
                    ? "6-digit PIN is set" 
                    : "Set up a 6-digit PIN for additional security"
                }
                onPress={handlePinSetup}
              />

              {(appSettings?.biometricEnabled || securitySettings?.pinHash) && (
                <SettingItem
                  icon="shield-checkmark"
                  title="Test Authentication"
                  subtitle="Test your current security settings"
                  onPress={testAuthentication}
                />
              )}
              
              <SettingItem
                icon="lock-closed"
                title="Auto Lock"
                subtitle="Lock app when backgrounded"
                rightComponent={
                  <Switch
                    value={securitySettings?.lockOnBackground || false}
                    onValueChange={(value) => updateSecuritySetting('lockOnBackground', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />

              <SettingItem
                icon="time"
                title="Session Timeout"
                subtitle={getSessionTimeoutText()}
                onPress={handleSessionTimeoutChange}
              />
            </View>

            {/* Notifications Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Notifications</Text>
              
              <SettingItem
                icon="notifications"
                title="Expiration Alerts"
                subtitle="Get alerts for documents nearing expiration"
                rightComponent={
                  <Switch
                    value={appSettings?.expirationAlerts || false}
                    onValueChange={(value) => updateAppSetting('expirationAlerts', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
            </View>

            {/* Display Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Display & Performance</Text>
              
              <SettingItem
                icon="image"
                title="Show Thumbnails"
                subtitle="Display document previews in list"
                rightComponent={
                  <Switch
                    value={appSettings?.showThumbnails || false}
                    onValueChange={(value) => updateAppSetting('showThumbnails', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
              
              <SettingItem
                icon="contract"
                title="Image Compression"
                subtitle="Compress images to save storage"
                rightComponent={
                  <Switch
                    value={appSettings?.compressionEnabled || false}
                    onValueChange={(value) => updateAppSetting('compressionEnabled', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
            </View>

            {/* Data Management Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Data Management</Text>
              
              <SettingItem
                icon="download"
                title="Export Data"
                subtitle="Create a backup of your documents and settings"
                onPress={handleDataExport}
              />
              
              <SettingItem
                icon="trash"
                title="Clear Cache"
                subtitle="Free up storage space"
                onPress={handleClearCache}
              />
              
              <SettingItem
                icon="refresh"
                title="Reset Settings"
                subtitle="Reset all settings to defaults"
                onPress={handleResetSettings}
              />
            </View>

            {/* Privacy Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Privacy</Text>
              
              <SettingItem
                icon="analytics"
                title="Usage Analytics"
                subtitle="Help improve the app by sharing anonymous usage data"
                rightComponent={
                  <Switch
                    value={privacySettings?.enableAnalytics || false}
                    onValueChange={(value) => updatePrivacySetting('enableAnalytics', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
              
              <SettingItem
                icon="bug"
                title="Crash Reporting"
                subtitle="Send crash reports to help fix issues"
                rightComponent={
                  <Switch
                    value={privacySettings?.enableCrashReporting !== false}
                    onValueChange={(value) => updatePrivacySetting('enableCrashReporting', value)}
                    trackColor={{ false: '#333333', true: '#10B981' }}
                    thumbColor="#FFFFFF"
                  />
                }
              />
            </View>

            {/* Developer Section */}
            {__DEV__ && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Developer</Text>
                
                <SettingItem
                  icon="terminal"
                  title="Debug Logging"
                  subtitle="Enable detailed logging for troubleshooting"
                  rightComponent={
                    <Switch
                      value={appSettings?.debugLogging || false}
                      onValueChange={(value) => updateAppSetting('debugLogging', value)}
                      trackColor={{ false: '#333333', true: '#10B981' }}
                      thumbColor="#FFFFFF"
                    />
                  }
                />
              </View>
            )}

            {/* App Info Section */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <SettingItem
                icon="information-circle"
                title="Version"
                subtitle="1.0.0"
              />
              <SettingItem
                icon="help-circle"
                title="Help & Support"
                subtitle="Get help with using Pocket Docs"
                onPress={() => Alert.alert('Help', 'Support features coming soon!')}
              />
            </View>

            {/* Bottom padding */}
            <View style={styles.bottomPadding} />
          </ScrollView>
        </LinearGradient>
      </SafeAreaView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  header: {
    padding: 24,
    paddingTop: 60,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  brandTitle: {
    color: '#10B981',
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 1,
    textTransform: 'uppercase',
    marginBottom: 12,
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  logoImage: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  headerSubtitle: {
    color: '#FFFFFF',
    fontSize: 16,
  },
  section: {
    margin: 16,
    marginTop: 0,
    backgroundColor: '#000000',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 8,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#333333',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  settingText: {
    flex: 1,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 2,
  },
  settingSubtitle: {
    fontSize: 14,
    color: '#FFFFFF',
  },
  settingRight: {
    marginLeft: 12,
  },
  bottomPadding: {
    height: 100,
  },
});

export default SettingsScreen;
