import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AppSettings {
  biometricEnabled: boolean;
  notificationsEnabled: boolean;
  expirationAlerts: boolean;
  autoLockEnabled: boolean;
  autoLockTimeout: number; // in minutes
  darkModeEnabled: boolean;
  showThumbnails: boolean;
  compressionEnabled: boolean;
  autoBackupEnabled: boolean;
  debugLogging: boolean;
  theme: 'dark' | 'light' | 'auto';
}

export interface SecuritySettings {
  requireBiometric: boolean;
  requirePin: boolean;
  pinHash: string | null; // Hashed 6-digit PIN
  lockOnBackground: boolean;
  sessionTimeout: number; // in minutes (0 = never timeout)
  clearClipboardTimeout: number; // in seconds
  maxLoginAttempts: number;
  failedAttempts: number;
  lockoutUntil: Date | null;
  lastAuthTime: Date | null; // Track when user last authenticated
}

export interface PrivacySettings {
  enableAnalytics: boolean;
  enableCrashReporting: boolean;
  shareUsageData: boolean;
}

const SETTINGS_KEY = '@pocket_docs_settings';
const SECURITY_SETTINGS_KEY = '@pocket_docs_security_settings';
const PRIVACY_SETTINGS_KEY = '@pocket_docs_privacy_settings';

class SettingsService {
  private static instance: SettingsService;

  private constructor() {}

  static getInstance(): SettingsService {
    if (!SettingsService.instance) {
      SettingsService.instance = new SettingsService();
    }
    return SettingsService.instance;
  }

  // Default Settings
  private getDefaultSettings(): AppSettings {
    return {
      biometricEnabled: false,
      notificationsEnabled: true,
      expirationAlerts: true,
      autoLockEnabled: true,
      autoLockTimeout: 5,
      darkModeEnabled: true,
      showThumbnails: true,
      compressionEnabled: true,
      autoBackupEnabled: false,
      debugLogging: false,
      theme: 'dark',
    };
  }

  private getDefaultSecuritySettings(): SecuritySettings {
    return {
      requireBiometric: false,
      requirePin: false,
      pinHash: null,
      lockOnBackground: true,
      sessionTimeout: 0, // 0 = never timeout during session
      clearClipboardTimeout: 30,
      maxLoginAttempts: 5,
      failedAttempts: 0,
      lockoutUntil: null,
      lastAuthTime: null,
    };
  }

  private getDefaultPrivacySettings(): PrivacySettings {
    return {
      enableAnalytics: false,
      enableCrashReporting: true,
      shareUsageData: false,
    };
  }

  // App Settings
  async getSettings(): Promise<AppSettings> {
    try {
      const settingsData = await AsyncStorage.getItem(SETTINGS_KEY);
      if (settingsData) {
        const parsed = JSON.parse(settingsData);
        return { ...this.getDefaultSettings(), ...parsed };
      }
      return this.getDefaultSettings();
    } catch (error) {
      console.error('Failed to load settings:', error);
      return this.getDefaultSettings();
    }
  }

  async updateSettings(settings: Partial<AppSettings>): Promise<void> {
    try {
      const currentSettings = await this.getSettings();
      const updatedSettings = { ...currentSettings, ...settings };
      await AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }

  async resetSettings(): Promise<void> {
    try {
      await AsyncStorage.removeItem(SETTINGS_KEY);
    } catch (error) {
      console.error('Failed to reset settings:', error);
      throw error;
    }
  }

  // Security Settings
  async getSecuritySettings(): Promise<SecuritySettings> {
    try {
      const settingsData = await AsyncStorage.getItem(SECURITY_SETTINGS_KEY);
      if (settingsData) {
        const parsed = JSON.parse(settingsData);
        return { ...this.getDefaultSecuritySettings(), ...parsed };
      }
      return this.getDefaultSecuritySettings();
    } catch (error) {
      console.error('Failed to load security settings:', error);
      return this.getDefaultSecuritySettings();
    }
  }

  async updateSecuritySettings(settings: Partial<SecuritySettings>): Promise<void> {
    try {
      const currentSettings = await this.getSecuritySettings();
      const updatedSettings = { ...currentSettings, ...settings };
      await AsyncStorage.setItem(SECURITY_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('Failed to save security settings:', error);
      throw error;
    }
  }

  // Privacy Settings
  async getPrivacySettings(): Promise<PrivacySettings> {
    try {
      const settingsData = await AsyncStorage.getItem(PRIVACY_SETTINGS_KEY);
      if (settingsData) {
        const parsed = JSON.parse(settingsData);
        return { ...this.getDefaultPrivacySettings(), ...parsed };
      }
      return this.getDefaultPrivacySettings();
    } catch (error) {
      console.error('Failed to load privacy settings:', error);
      return this.getDefaultPrivacySettings();
    }
  }

  async updatePrivacySettings(settings: Partial<PrivacySettings>): Promise<void> {
    try {
      const currentSettings = await this.getPrivacySettings();
      const updatedSettings = { ...currentSettings, ...settings };
      await AsyncStorage.setItem(PRIVACY_SETTINGS_KEY, JSON.stringify(updatedSettings));
    } catch (error) {
      console.error('Failed to save privacy settings:', error);
      throw error;
    }
  }

  // Utility methods
  async clearAllSettings(): Promise<void> {
    try {
      await AsyncStorage.multiRemove([
        SETTINGS_KEY,
        SECURITY_SETTINGS_KEY,
        PRIVACY_SETTINGS_KEY,
      ]);
    } catch (error) {
      console.error('Failed to clear all settings:', error);
      throw error;
    }
  }

  async exportSettings(): Promise<string> {
    try {
      const appSettings = await this.getSettings();
      const securitySettings = await this.getSecuritySettings();
      const privacySettings = await this.getPrivacySettings();

      const exportData = {
        appSettings,
        securitySettings,
        privacySettings,
        exportedAt: new Date().toISOString(),
        version: '1.0.0',
      };

      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('Failed to export settings:', error);
      throw error;
    }
  }

  async importSettings(settingsJson: string): Promise<void> {
    try {
      const importData = JSON.parse(settingsJson);
      
      if (importData.appSettings) {
        await this.updateSettings(importData.appSettings);
      }
      if (importData.securitySettings) {
        await this.updateSecuritySettings(importData.securitySettings);
      }
      if (importData.privacySettings) {
        await this.updatePrivacySettings(importData.privacySettings);
      }
    } catch (error) {
      console.error('Failed to import settings:', error);
      throw error;
    }
  }

  // PIN Security Methods
  private hashPin(pin: string): string {
    // Simple hash for demonstration - in production, use proper crypto
    let hash = 0;
    for (let i = 0; i < pin.length; i++) {
      const char = pin.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }

  async setPinSecurity(pin: string): Promise<void> {
    if (pin.length !== 6 || !/^\d{6}$/.test(pin)) {
      throw new Error('PIN must be exactly 6 digits');
    }

    const pinHash = this.hashPin(pin);
    await this.updateSecuritySettings({
      requirePin: true,
      pinHash,
      failedAttempts: 0,
      lockoutUntil: null,
    });
  }

  async verifyPin(pin: string): Promise<boolean> {
    try {
      const settings = await this.getSecuritySettings();
      
      // Check if locked out
      if (settings.lockoutUntil && new Date() < new Date(settings.lockoutUntil)) {
        throw new Error('Account is temporarily locked due to too many failed attempts');
      }

      if (!settings.pinHash) {
        return false;
      }

      const inputHash = this.hashPin(pin);
      const isValid = inputHash === settings.pinHash;

      if (isValid) {
        // Reset failed attempts and update last auth time on successful login
        await this.updateSecuritySettings({
          failedAttempts: 0,
          lockoutUntil: null,
          lastAuthTime: new Date(),
        });
        return true;
      } else {
        // Increment failed attempts
        const newFailedAttempts = settings.failedAttempts + 1;
        let lockoutUntil = null;

        if (newFailedAttempts >= settings.maxLoginAttempts) {
          // Lock out for 30 minutes
          lockoutUntil = new Date(Date.now() + 30 * 60 * 1000);
        }

        await this.updateSecuritySettings({
          failedAttempts: newFailedAttempts,
          lockoutUntil,
        });

        return false;
      }
    } catch (error) {
      console.error('Failed to verify PIN:', error);
      throw error;
    }
  }

  async recordSuccessfulAuth(): Promise<void> {
    await this.updateSecuritySettings({
      failedAttempts: 0,
      lockoutUntil: null,
      lastAuthTime: new Date(),
    });
  }

  async isSessionValid(): Promise<boolean> {
    try {
      const settings = await this.getSecuritySettings();
      
      // If no session timeout is set (0), session never expires during app usage
      if (settings.sessionTimeout === 0) {
        return true;
      }
      
      // If no last auth time, session is invalid
      if (!settings.lastAuthTime) {
        return false;
      }
      
      // Check if session has expired
      const lastAuth = new Date(settings.lastAuthTime);
      const now = new Date();
      const timeDiff = now.getTime() - lastAuth.getTime();
      const timeoutMs = settings.sessionTimeout * 60 * 1000; // Convert minutes to milliseconds
      
      return timeDiff < timeoutMs;
    } catch (error) {
      console.error('Failed to check session validity:', error);
      return false;
    }
  }

  async removePinSecurity(): Promise<void> {
    await this.updateSecuritySettings({
      requirePin: false,
      pinHash: null,
      failedAttempts: 0,
      lockoutUntil: null,
    });
  }

  async isPinRequired(): Promise<boolean> {
    const settings = await this.getSecuritySettings();
    return settings.requirePin && settings.pinHash !== null;
  }

  async isSecurityRequired(): Promise<boolean> {
    const appSettings = await this.getSettings();
    const securitySettings = await this.getSecuritySettings();
    
    return appSettings.biometricEnabled || (securitySettings.requirePin && securitySettings.pinHash !== null);
  }

  async getRemainingLockoutTime(): Promise<number> {
    const settings = await this.getSecuritySettings();
    
    if (!settings.lockoutUntil) return 0;
    
    const now = new Date().getTime();
    const lockoutTime = new Date(settings.lockoutUntil).getTime();
    
    return Math.max(0, lockoutTime - now);
  }
}

export default SettingsService;
