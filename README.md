# Pocket Docs 📱

A secure, offline-first mobile document management application built with React Native and Expo.

![Pocket Docs Logo](./assets/icon.png)

## 🚀 Features

### 🔐 Security First
- **End-to-end encryption** using AES encryption
- **Offline-first design** - works without internet connection
- **Local storage only** - no cloud dependency
- **Privacy-focused** - documents never leave your device

### 📂 Smart Organization
- **Document categories**: Identity, Travel, Education, Medical, Legal, Financial
- **Smart search** functionality to quickly find documents
- **Tag-based organization** for custom categorization
- **Expiration alerts** to notify users of expiring documents

### 🎨 Beautiful UI
- **Glass morphism design** with blur effects and translucent elements
- **Intuitive navigation** with bottom tab bar
- **Category-based color coding** for visual organization
- **Responsive design** for various screen sizes

### 📱 Mobile-First Experience
- **Cross-platform** - works on iOS and Android
- **Camera integration** for document scanning
- **File picker** for importing existing documents
- **Touch-friendly interface** optimized for mobile use

## 🛠 Technology Stack

- **React Native** - Cross-platform mobile development
- **Expo** - Development platform and tools
- **TypeScript** - Type safety and better development experience
- **React Navigation** - Navigation library
- **Expo SQLite** - Local database storage
- **Expo Crypto** - Encryption services
- **Expo File System** - File management
- **NativeWind** - Tailwind CSS for React Native (planned)

## 📁 Project Structure

```
src/
├── components/          # Reusable UI components
│   ├── GlassContainer.tsx
│   └── DocumentCard.tsx
├── screens/            # Screen components
│   ├── HomeScreen.tsx
│   ├── DocumentsScreen.tsx
│   ├── AddDocumentScreen.tsx
│   ├── SettingsScreen.tsx
│   └── DocumentViewScreen.tsx
├── services/           # Business logic services
│   ├── DocumentService.ts
│   └── EncryptionService.ts
├── types/              # TypeScript type definitions
│   └── index.ts
├── hooks/              # Custom React hooks
│   └── useDocuments.ts
└── navigation/         # Navigation configuration
    └── RootNavigator.tsx
```

## 🚀 Getting Started

### Prerequisites
- Node.js (14 or later)
- npm or yarn
- Expo CLI (`npm install -g @expo/cli`)
- iOS Simulator (for iOS development) or Android Emulator (for Android development)

### Installation

1. Clone the repository:
```bash
git clone [repository-url]
cd PocketDocs
```

2. Install dependencies:
```bash
npm install
```

3. Start the development server:
```bash
npm start
```

4. Run on your preferred platform:
```bash
# iOS
npm run ios

# Android
npm run android

# Web (for testing)
npm run web
```

### Development Commands

```bash
# Start development server
npm start

# Run on iOS simulator
npm run ios

# Run on Android emulator
npm run android

# Run on web browser
npm run web

# Type checking
npx tsc

# Reset cache
npx expo start --clear
```

## 🏗 Architecture

### Security Architecture
- **EncryptionService**: Handles all encryption/decryption operations
- **Local-only storage**: All data stored on device using SQLite
- **Key management**: Secure key generation and storage

### Data Flow
1. **Document Upload**: User selects/captures document
2. **Encryption**: Document encrypted using EncryptionService
3. **Storage**: Encrypted document stored locally with metadata
4. **Retrieval**: Documents decrypted on-demand for viewing

### Offline-First Design
- All functionality works without internet connection
- Local SQLite database for metadata
- File system for encrypted document storage
- No external API dependencies

## 📱 App Screens

### Home Screen
- Overview of document statistics
- Recent documents display
- Expiration alerts
- Quick access to main features

### Documents Screen
- List of all documents
- Category filtering
- Search functionality
- Grid/list view options

### Add Document Screen
- Document capture/upload
- Category selection
- Metadata entry
- Tag management

### Settings Screen
- Security settings
- Storage management
- Export/backup options
- App preferences

## 🔒 Security Features

### Encryption
- AES-256 encryption for document storage
- Secure key generation using Expo Crypto
- Key derivation from device-specific data

### Privacy
- No telemetry or analytics
- No internet connectivity required
- Documents never uploaded to cloud
- User data remains on device

## 🔧 Configuration

### Environment Setup
The app uses Expo configuration in `app.json`:
- App name and slug
- Icon and splash screen
- Platform-specific settings
- Build configurations

### Styling Configuration
- Tailwind CSS configuration in `tailwind.config.js`
- NativeWind setup in `metro.config.js`
- Global styles in `global.css`

## 📊 Performance

### Optimization Strategies
- Lazy loading of document thumbnails
- Efficient SQLite queries with indexes
- Chunked file processing for large documents
- Memory-efficient image handling

### Storage Management
- Automatic cleanup of temporary files
- Compressed thumbnail generation
- Efficient metadata caching

## 🧪 Testing

```bash
# Run tests (when implemented)
npm test

# Type checking
npx tsc --noEmit

# Linting (when configured)
npm run lint
```

## 📦 Building for Production

### iOS Build
```bash
# Build for iOS
npx expo build:ios

# Or with EAS Build
npx eas build --platform ios
```

### Android Build
```bash
# Build for Android
npx expo build:android

# Or with EAS Build
npx eas build --platform android
```

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 🙏 Acknowledgments

- Expo team for the excellent development platform
- React Native community for tools and resources
- Contributors and testers

## 📞 Support

For support, please contact us at support@pocketdocs.app or create an issue in the repository.

---

**Pocket Docs** - Your secure, private document wallet. Keep your important documents safe, organized, and always accessible.
