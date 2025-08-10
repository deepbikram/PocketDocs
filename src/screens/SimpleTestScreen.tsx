import React from 'react';
import { View, Text, StyleSheet, SafeAreaView } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const SimpleTestScreen: React.FC = () => {
  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#3B82F6', '#1D4ED8']}
        style={styles.gradient}
      >
        <View style={styles.content}>
          <Text style={styles.title}>🔐 Pocket Docs</Text>
          <Text style={styles.subtitle}>Your secure document wallet</Text>
          <Text style={styles.description}>
            A secure, offline-first mobile document management application
          </Text>
          <View style={styles.features}>
            <Text style={styles.feature}>✅ PIN-secured access</Text>
            <Text style={styles.feature}>✅ Offline-first design</Text>
            <Text style={styles.feature}>✅ Glass morphism UI</Text>
            <Text style={styles.feature}>✅ Smart categorization</Text>
            <Text style={styles.feature}>✅ Expiration alerts</Text>
          </View>
          <Text style={styles.note}>
            App is ready for mobile development!
          </Text>
        </View>
      </LinearGradient>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 20,
    textAlign: 'center',
  },
  description: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    marginBottom: 30,
    maxWidth: 300,
  },
  features: {
    alignItems: 'flex-start',
    marginBottom: 30,
  },
  feature: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 8,
  },
  note: {
    fontSize: 14,
    color: 'rgba(255, 255, 255, 0.7)',
    textAlign: 'center',
    fontStyle: 'italic',
  },
});

export default SimpleTestScreen;
