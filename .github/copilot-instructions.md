<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Pocket Docs - Custom Copilot Instructions

## Project Overview
Pocket Docs is a secure, offline-first mobile document management application built with React Native and Expo. The app prioritizes privacy, security, and offline accessibility.

## Core Architecture Principles
- **Security First**: All data is encrypted using EncryptionService.ts
- **Offline First**: App must work without internet connection
- **Privacy**: Documents never leave the device, no cloud dependency
- **Glass Morphism UI**: Use blur effects and translucent elements
- **TypeScript**: Strong typing throughout the application

## Technology Stack
- React Native + Expo
- TypeScript for type safety
- NativeWind (Tailwind CSS for React Native) for styling
- React Navigation for navigation
- Expo modules for native functionality

## Coding Standards
1. Use TypeScript interfaces for all data structures
2. Implement proper error handling and validation
3. Follow React Native best practices
4. Use NativeWind classes for styling
5. Ensure all components are accessible
6. Implement proper loading states and error boundaries

## Key Features to Remember
- Document categories: Identity, Travel, Education, Medical, Legal, Financial
- Glass morphism UI with blur effects
- Search functionality
- Expiration date tracking and alerts
- Offline-first architecture
- Encrypted local storage

## File Structure Guidelines
- `/src/components/` - Reusable UI components
- `/src/screens/` - Screen components
- `/src/services/` - Business logic (encryption, storage, etc.)
- `/src/types/` - TypeScript type definitions
- `/src/hooks/` - Custom React hooks
- `/src/navigation/` - Navigation configuration

## Security Guidelines
- Always use EncryptionService for sensitive data
- Validate all user inputs
- Implement proper error handling without exposing sensitive information
- Use secure storage practices
