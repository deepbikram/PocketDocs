import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Image,
  ScrollView,
  TouchableOpacity,
  Alert,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useRoute, useNavigation } from '@react-navigation/native';

import { Document, DocumentCategory } from '../types';
import DocumentService from '../services/DocumentService';

interface RouteParams {
  documentId: string;
}

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

// Category color mapping
const getCategoryConfig = (category: DocumentCategory) => {
  const configs = {
    [DocumentCategory.IDENTITY]: { color: '#3B82F6', icon: 'person-circle', name: 'Identity' },
    [DocumentCategory.TRAVEL]: { color: '#10B981', icon: 'airplane', name: 'Travel' },
    [DocumentCategory.EDUCATION]: { color: '#8B5CF6', icon: 'school', name: 'Education' },
    [DocumentCategory.MEDICAL]: { color: '#EF4444', icon: 'medical', name: 'Medical' },
    [DocumentCategory.LEGAL]: { color: '#F59E0B', icon: 'document-text', name: 'Legal' },
    [DocumentCategory.FINANCIAL]: { color: '#06B6D4', icon: 'card', name: 'Financial' },
  };
  return configs[category] || { color: '#6B7280', icon: 'document', name: 'Other' };
};

const DocumentViewScreen: React.FC = () => {
  const route = useRoute();
  const navigation = useNavigation();
  const { documentId } = route.params as RouteParams;
  
  const [document, setDocument] = useState<Document | null>(null);
  const [loading, setLoading] = useState(true);
  const [imageLoading, setImageLoading] = useState(true);
  const [decryptedImageUri, setDecryptedImageUri] = useState<string | null>(null);
  const [showDetails, setShowDetails] = useState(false);
  
  const documentService = DocumentService.getInstance();

  useEffect(() => {
    loadDocument();
  }, [documentId]);

  // Set up header with logo button and document title
  useEffect(() => {
    if (!document?.category) return;
    
    const categoryConfig = getCategoryConfig(document.category);
    
    navigation.setOptions({
      headerTitle: () => (
        <View style={styles.headerTitleContainer}>
          <View style={[styles.headerCategoryBadge, { backgroundColor: categoryConfig.color }]}>
            <Ionicons 
              name={categoryConfig.icon as keyof typeof Ionicons.glyphMap} 
              size={14} 
              color="white" 
            />
            <Text style={styles.headerCategoryText}>{categoryConfig.name.toUpperCase()}</Text>
          </View>
          <Text style={styles.headerTitleText}>{document?.title || 'Document'}</Text>
        </View>
      ),
      headerRight: () => (
        <View style={styles.headerRightContainer}>
          <TouchableOpacity
            onPress={() => {
              // Info button functionality - you can customize this
              Alert.alert(
                'Document Info',
                `Title: ${document?.title}\nCategory: ${getCategoryConfig(document?.category).name}\nCreated: ${document?.createdAt ? new Date(document.createdAt).toLocaleDateString() : 'Unknown'}`,
                [{ text: 'OK' }]
              );
            }}
            style={styles.headerInfoButton}
            activeOpacity={0.7}
          >
            <Ionicons name="information-circle-outline" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setShowDetails(!showDetails)}
            style={styles.headerButton}
            activeOpacity={0.7}
          >
            <Image
              source={require('../../assets/icon.png')}
              style={styles.headerLogo}
              resizeMode="contain"
            />
          </TouchableOpacity>
        </View>
      ),
    });
  }, [navigation, showDetails, document?.title]);

  const loadDocument = async () => {
    try {
      setLoading(true);
      const doc = await documentService.getDocumentById(documentId);
      if (doc) {
        setDocument(doc);
        console.log('Loaded document:', doc.title, 'Image path:', doc.filePath);
        
        // Try to get decrypted image URI
        setImageLoading(true);
        const imageUri = await documentService.getDecryptedImageUri(doc);
        setDecryptedImageUri(imageUri);
        console.log('Decrypted image URI:', imageUri ? 'Success' : 'Failed');
        setImageLoading(false);
      } else {
        Alert.alert('Error', 'Document not found');
        navigation.goBack();
      }
    } catch (error) {
      console.error('Failed to load document:', error);
      Alert.alert('Error', 'Failed to load document');
      navigation.goBack();
    } finally {
      setLoading(false);
    }
  };

  const getImageSource = () => {
    // Use decrypted image URI if available
    if (decryptedImageUri) {
      return { uri: decryptedImageUri };
    }
    
    if (!document) return null;
    
    const imageUri = document.thumbnailPath || document.filePath;
    
    // Check if it's a web URL
    if (imageUri && (imageUri.startsWith('http') || imageUri.startsWith('data:'))) {
      return { uri: imageUri };
    }
    
    return null;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatDate = (date: Date) => {
    return new Intl.DateTimeFormat('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(date));
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={false} />
        <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>Loading document...</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  if (!document) {
    return (
      <SafeAreaView style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={false} />
        <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
          <View style={styles.errorContainer}>
            <Text style={styles.errorText}>Document not found</Text>
          </View>
        </LinearGradient>
      </SafeAreaView>
    );
  }

  const imageSource = getImageSource();
  const showImage = imageSource !== null;

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={false} />
      <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
        <ScrollView style={styles.scrollView} contentContainerStyle={styles.scrollContent}>
          {/* Document Title */}
          <View style={styles.titleContainer}>
            <Text style={styles.documentTitle}>{document.title}</Text>
          </View>

          {/* Image Display */}
          <View style={styles.imageContainer}>
            {showImage ? (
              <>
                {imageLoading && (
                  <View style={styles.imagePlaceholder}>
                    <Text style={styles.imagePlaceholderText}>
                      {document.filePath?.includes('.enc') ? 'Decrypting image...' : 'Loading image...'}
                    </Text>
                  </View>
                )}
                <Image
                  source={imageSource}
                  style={[styles.documentImage, imageLoading && { display: 'none' }]}
                  resizeMode="contain"
                  onLoad={() => {
                    setImageLoading(false);
                    console.log('✅ Document image loaded successfully');
                  }}
                  onError={(error) => {
                    setImageLoading(false);
                    console.log('❌ Document image failed to load:', error.nativeEvent);
                  }}
                />
              </>
            ) : (
              <View style={styles.noImageContainer}>
                <Ionicons name="document-text" size={64} color="#9CA3AF" />
                <Text style={styles.noImageText}>
                  No Image Preview Available
                </Text>
              </View>
            )}
          </View>

          {/* Document Details */}
          {showDetails && (
            <View style={styles.detailsContainer}>
              <View style={styles.detailsHeader}>
                <Text style={styles.detailsTitle}>Document Details</Text>
              </View>

              {document.metadata.description && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Description:</Text>
                  <Text style={styles.detailValue}>{document.metadata.description}</Text>
                </View>
              )}

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>File Size:</Text>
                <Text style={styles.detailValue}>{formatFileSize(document.metadata.fileSize)}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>File Type:</Text>
                <Text style={styles.detailValue}>{document.metadata.mimeType}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Created:</Text>
                <Text style={styles.detailValue}>{formatDate(document.createdAt)}</Text>
              </View>

              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Updated:</Text>
                <Text style={styles.detailValue}>{formatDate(document.updatedAt)}</Text>
              </View>

              {document.metadata.expirationDate && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Expires:</Text>
                  <Text style={styles.detailValue}>
                    {formatDate(new Date(document.metadata.expirationDate))}
                  </Text>
                </View>
              )}

              {document.metadata.issuer && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Issuer:</Text>
                  <Text style={styles.detailValue}>{document.metadata.issuer}</Text>
                </View>
              )}

              {document.metadata.documentNumber && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Document Number:</Text>
                  <Text style={styles.detailValue}>{document.metadata.documentNumber}</Text>
                </View>
              )}

              {document.tags && document.tags.length > 0 && (
                <View style={styles.detailRow}>
                  <Text style={styles.detailLabel}>Tags:</Text>
                  <View style={styles.tagsContainer}>
                    {document.tags.map((tag, index) => (
                      <View key={index} style={styles.tag}>
                        <Text style={styles.tagText}>{tag}</Text>
                      </View>
                    ))}
                  </View>
                </View>
              )}
            </View>
          )}
        </ScrollView>
      </LinearGradient>
    </SafeAreaView>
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
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorText: {
    color: '#EF4444',
    fontSize: 18,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: 100,
  },
  titleContainer: {
    padding: 20,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  documentTitle: {
    color: '#FFFFFF',
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 4,
  },
  documentCategory: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#3B82F6',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    marginBottom: 12,
  },
  categoryBadgeText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 6,
    textTransform: 'uppercase',
  },
  imageContainer: {
    padding: 20,
    alignItems: 'center',
  },
  documentImage: {
    width: screenWidth - 40,
    height: Math.min(screenHeight * 0.5, 400),
    borderRadius: 12,
    backgroundColor: '#1F2937',
  },
  imagePlaceholder: {
    width: screenWidth - 40,
    height: Math.min(screenHeight * 0.5, 400),
    borderRadius: 12,
    backgroundColor: '#1F2937',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
  },
  imagePlaceholderText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
  },
  noImageContainer: {
    width: screenWidth - 40,
    height: 200,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#1F2937',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#374151',
  },
  noImageText: {
    color: '#9CA3AF',
    fontSize: 16,
    fontWeight: '500',
    marginTop: 12,
    textAlign: 'center',
  },
  detailsContainer: {
    margin: 20,
    marginTop: 0,
    backgroundColor: '#000000',
    borderRadius: 12,
    padding: 20,
    borderWidth: 1,
    borderColor: '#374151',
  },
  detailsHeader: {
    marginBottom: 16,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#374151',
  },
  detailsTitle: {
    color: '#FFFFFF',
    fontSize: 18,
    fontWeight: '600',
  },
  detailRow: {
    marginBottom: 12,
  },
  detailLabel: {
    color: '#9CA3AF',
    fontSize: 14,
    fontWeight: '500',
    marginBottom: 4,
  },
  detailValue: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '400',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  tag: {
    backgroundColor: '#374151',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    marginBottom: 4,
  },
  tagText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '500',
  },
  headerButton: {
    marginRight: 15,
  },
  headerLogo: {
    width: 24,
    height: 24,
    tintColor: '#FFFFFF',
  },
  headerRightContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerInfoButton: {
    marginRight: 10,
    padding: 4,
  },
  headerTitleContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerCategoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  headerCategoryText: {
    color: 'white',
    fontSize: 10,
    fontWeight: '700',
    marginLeft: 4,
    letterSpacing: 0.5,
  },
  headerTitleText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default DocumentViewScreen;
