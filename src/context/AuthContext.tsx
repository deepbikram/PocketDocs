import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import SettingsService from '../services/SettingsService';

interface AuthContextType {
  isAuthenticated: boolean;
  isAuthRequired: boolean;
  isLoading: boolean;
  authenticate: () => Promise<void>;
  logout: () => void;
  checkAuthRequirement: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isAuthRequired, setIsAuthRequired] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [appState, setAppState] = useState<AppStateStatus>(AppState.currentState);
  const [sessionActive, setSessionActive] = useState(false);

  const settingsService = SettingsService.getInstance();

  useEffect(() => {
    initializeAuth();
    
    // Listen to app state changes
    const subscription = AppState.addEventListener('change', handleAppStateChange);
    
    return () => {
      subscription?.remove();
    };
  }, []);

  const handleAppStateChange = async (nextAppState: AppStateStatus) => {
    console.log('App state changed from', appState, 'to', nextAppState);
    
    // If app is going to background, mark session as inactive
    if (appState === 'active' && (nextAppState === 'background' || nextAppState === 'inactive')) {
      console.log('App going to background - session will require re-auth');
      setSessionActive(false);
      
      // Check if auto-lock is enabled
      const securitySettings = await settingsService.getSecuritySettings();
      if (securitySettings.lockOnBackground) {
        setIsAuthenticated(false);
      }
    }
    
    // If app is coming to foreground from background, require re-authentication
    if ((appState === 'background' || appState === 'inactive') && nextAppState === 'active') {
      console.log('App coming to foreground - checking authentication');
      const isRequired = await settingsService.isSecurityRequired();
      if (isRequired && !sessionActive) {
        setIsAuthenticated(false);
      }
    }
    
    setAppState(nextAppState);
  };

  const initializeAuth = async () => {
    try {
      setIsLoading(true);
      console.log('Initializing authentication...');
      await checkAuthRequirement();
      
      // On app launch, always require authentication if security is enabled
      const isRequired = await settingsService.isSecurityRequired();
      if (isRequired) {
        console.log('Security is required - user must authenticate');
        setIsAuthenticated(false);
        setSessionActive(false);
      } else {
        console.log('No security required - user is authenticated');
        setIsAuthenticated(true);
        setSessionActive(true);
      }
    } catch (error) {
      console.error('Failed to initialize auth:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkAuthRequirement = async () => {
    try {
      const isRequired = await settingsService.isSecurityRequired();
      setIsAuthRequired(isRequired);
      console.log('Auth requirement check:', isRequired ? 'Required' : 'Not required');
      
      // If no auth is required, user is automatically authenticated with active session
      if (!isRequired) {
        setIsAuthenticated(true);
        setSessionActive(true);
      }
    } catch (error) {
      console.error('Failed to check auth requirement:', error);
      setIsAuthRequired(false);
      setIsAuthenticated(true);
      setSessionActive(true);
    }
  };

  const authenticate = async () => {
    console.log('User successfully authenticated - starting session');
    setIsAuthenticated(true);
    setSessionActive(true);
  };

  const logout = () => {
    console.log('User logged out - ending session');
    setIsAuthenticated(false);
    setSessionActive(false);
  };

  const value: AuthContextType = {
    isAuthenticated,
    isAuthRequired,
    isLoading,
    authenticate,
    logout,
    checkAuthRequirement,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};

export default AuthContext;
