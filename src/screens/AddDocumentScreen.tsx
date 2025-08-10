import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  SafeAreaView,
  TouchableOpacity,
  TextInput,
  Alert,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useNavigation } from '@react-navigation/native';

import { DocumentCategory } from '../types';
import DocumentService from '../services/DocumentService';

const AddDocumentScreen: React.FC = () => {
  const navigation = useNavigation();
  const [title, setTitle] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | null>(null);
  const [tags, setTags] = useState('');
  const [expirationDate, setExpirationDate] = useState('');
  const [description, setDescription] = useState('');
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [initialized, setInitialized] = useState(false);

  const documentService = DocumentService.getInstance();

  React.useEffect(() => {
    initializeService();
  }, []);

  const initializeService = async () => {
    try {
      await documentService.initialize();
      setInitialized(true);
    } catch (error) {
      console.error('Failed to initialize document service:', error);
      Alert.alert('Error', 'Failed to initialize the app. Please restart.');
    }
  };

  const categories = [
    { key: DocumentCategory.IDENTITY, name: 'Identity', icon: 'person-circle', color: '#3B82F6' },
    { key: DocumentCategory.TRAVEL, name: 'Travel', icon: 'airplane', color: '#10B981' },
    { key: DocumentCategory.EDUCATION, name: 'Education', icon: 'school', color: '#8B5CF6' },
    { key: DocumentCategory.MEDICAL, name: 'Medical', icon: 'medical', color: '#EF4444' },
    { key: DocumentCategory.LEGAL, name: 'Legal', icon: 'document-text', color: '#F59E0B' },
    { key: DocumentCategory.FINANCIAL, name: 'Financial', icon: 'card', color: '#06B6D4' },
  ];

  const pickDocument = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedFile(asset);
      }
    } catch (error) {
      console.error('Error picking document:', error);
      Alert.alert('Error', 'Failed to pick document');
    }
  };

  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestCameraPermissionsAsync();
      if (!permissionResult.granted) {
        Alert.alert('Permission Required', 'Camera permission is needed to take photos');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: 'images',
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setSelectedFile({
          uri: asset.uri,
          name: `photo_${Date.now()}.jpg`,
          mimeType: 'image/jpeg',
          size: asset.fileSize || 0,
        });
      }
    } catch (error) {
      console.error('Error taking photo:', error);
      Alert.alert('Error', 'Failed to take photo');
    }
  };

  const saveDocument = async () => {
    if (!selectedFile || !title.trim() || !selectedCategory) {
      Alert.alert('Missing Information', 'Please fill in all required fields and select a file');
      return;
    }

    setSaving(true);
    try {
      const tagArray = tags.split(',').map(tag => tag.trim()).filter(tag => tag.length > 0);
      
      let expiry: Date | undefined;
      if (expirationDate) {
        expiry = new Date(expirationDate);
        if (isNaN(expiry.getTime())) {
          Alert.alert('Invalid Date', 'Please enter a valid expiration date (YYYY-MM-DD)');
          setSaving(false);
          return;
        }
      }

      await documentService.saveDocument(
        title.trim(),
        selectedCategory,
        selectedFile.uri,
        {
          expirationDate: expiry,
          description: description.trim() || undefined,
          fileSize: selectedFile.size || 0,
          mimeType: selectedFile.mimeType || 'application/octet-stream',
        },
        tagArray
      );

      Alert.alert('Success', 'Document saved successfully', [
        { text: 'OK', onPress: () => {
          resetForm();
          // Navigate back to Home tab
          (navigation as any).navigate('Home');
        }}
      ]);
    } catch (error) {
      console.error('Error saving document:', error);
      Alert.alert('Error', 'Failed to save document');
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setTitle('');
    setSelectedCategory(null);
    setTags('');
    setExpirationDate('');
    setDescription('');
    setSelectedFile(null);
  };

  const renderCategoryItem = (category: typeof categories[0]) => (
    <TouchableOpacity
      key={category.key}
      style={[
        styles.categoryButton,
        {
          backgroundColor: selectedCategory === category.key 
            ? `${category.color}20` 
            : 'rgba(255, 255, 255, 0.1)',
          borderColor: selectedCategory === category.key ? category.color : 'rgba(255, 255, 255, 0.2)',
        }
      ]}
      onPress={() => setSelectedCategory(category.key)}
    >
      <Ionicons
        name={category.icon as any}
        size={24}
        color={selectedCategory === category.key ? category.color : '#6B7280'}
      />
      <Text
        style={[
          styles.categoryButtonText,
          { color: selectedCategory === category.key ? category.color : '#6B7280' }
        ]}
      >
        {category.name}
      </Text>
    </TouchableOpacity>
  );

  if (!initialized) {
    return (
      <View style={[styles.container, { backgroundColor: '#000000' }]}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />
        <SafeAreaView style={[styles.container, { backgroundColor: '#000000' }]}>
          <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Initializing...</Text>
            </View>
          </LinearGradient>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: '#000000' }]}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />
      <SafeAreaView style={[styles.container, { backgroundColor: '#000000' }]}>
        <LinearGradient
          colors={['#000000', '#000000']}
          style={styles.gradient}
        >
        <ScrollView style={styles.scrollView}>
          {/* Header */}
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Add Document</Text>
            <Text style={styles.headerSubtitle}>Secure your important files</Text>
          </View>

          {/* File Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Select File</Text>
            
            {selectedFile ? (
              <View style={styles.selectedFile}>
                <Ionicons name="document" size={24} color="#3B82F6" />
                <View style={styles.fileInfo}>
                  <Text style={styles.fileName}>{selectedFile.name}</Text>
                  <Text style={styles.fileSize}>
                    {selectedFile.size ? `${(selectedFile.size / 1024).toFixed(1)} KB` : 'Unknown size'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setSelectedFile(null)}>
                  <Ionicons name="close-circle" size={24} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ) : (
              <View style={styles.filePickers}>
                <TouchableOpacity style={styles.pickerButton} onPress={pickDocument}>
                  <Ionicons name="folder-outline" size={24} color="#3B82F6" />
                  <Text style={styles.pickerButtonText}>Choose File</Text>
                </TouchableOpacity>
                
                <TouchableOpacity style={styles.pickerButton} onPress={takePhoto}>
                  <Ionicons name="camera-outline" size={24} color="#3B82F6" />
                  <Text style={styles.pickerButtonText}>Take Photo</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* Document Details */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Document Details</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Title *</Text>
              <TextInput
                style={styles.textInput}
                value={title}
                onChangeText={setTitle}
                placeholder="Enter document title"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Description</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={description}
                onChangeText={setDescription}
                placeholder="Enter description (optional)"
                placeholderTextColor="#9CA3AF"
                multiline
                numberOfLines={3}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tags</Text>
              <TextInput
                style={styles.textInput}
                value={tags}
                onChangeText={setTags}
                placeholder="Enter tags separated by commas"
                placeholderTextColor="#9CA3AF"
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Expiration Date</Text>
              <TextInput
                style={styles.textInput}
                value={expirationDate}
                onChangeText={setExpirationDate}
                placeholder="YYYY-MM-DD (optional)"
                placeholderTextColor="#9CA3AF"
              />
            </View>
          </View>

          {/* Category Selection */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Category *</Text>
            <View style={styles.categoriesGrid}>
              {categories.map(renderCategoryItem)}
            </View>
          </View>

          {/* Save Button */}
          <TouchableOpacity
            style={[styles.saveButton, saving && styles.saveButtonDisabled]}
            onPress={saveDocument}
            disabled={saving}
          >
            <Text style={styles.saveButtonText}>
              {saving ? 'Saving...' : 'Save Document'}
            </Text>
            {!saving && <Ionicons name="save" size={20} color="white" />}
          </TouchableOpacity>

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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '500',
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
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  section: {
    margin: 16,
    marginTop: 0,
    backgroundColor: '#000000',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 16,
  },
  selectedFile: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    padding: 12,
    borderRadius: 8,
  },
  fileInfo: {
    flex: 1,
    marginLeft: 12,
  },
  fileName: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
  },
  fileSize: {
    fontSize: 12,
    color: '#FFFFFF',
  },
  filePickers: {
    flexDirection: 'row',
    gap: 12,
  },
  pickerButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: 'rgba(59, 130, 246, 0.3)',
  },
  pickerButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#3B82F6',
    marginLeft: 8,
  },
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#FFFFFF',
    marginBottom: 8,
  },
  textInput: {
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    color: '#1F2937',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  textArea: {
    height: 80,
    textAlignVertical: 'top',
  },
  categoriesGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: '48%',
  },
  categoryButtonText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 8,
  },
  saveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#10B981',
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 8,
  },
  saveButtonDisabled: {
    backgroundColor: '#9CA3AF',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: 'white',
  },
  bottomPadding: {
    height: 100,
  },
});

export default AddDocumentScreen;
