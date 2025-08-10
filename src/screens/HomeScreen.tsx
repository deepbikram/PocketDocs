import React, { useEffect, useState, useCallback, useMemo, memo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
  StatusBar,
  Image,
  Animated,
  Alert,
  InteractionManager,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { Swipeable } from 'react-native-gesture-handler';
import DraggableFlatList, { RenderItemParams, ScaleDecorator } from 'react-native-draggable-flatlist';
import { useFocusEffect, useNavigation } from '@react-navigation/native';

import { Document, DocumentCategory, SearchFilters } from '../types';
import DocumentService from '../services/DocumentService';

// Memoized document item component for better performance
const DocumentItem = memo(({ 
  item, 
  drag, 
  isActive, 
  isDragging, 
  categoryConfig, 
  decryptedImageUri, 
  hasImageFailed, 
  onImageError, 
  onImageLoad, 
  onPress, 
  renderRightAction 
}: {
  item: Document;
  drag: () => void;
  isActive: boolean;
  isDragging: boolean;
  categoryConfig: any;
  decryptedImageUri?: string | null;
  hasImageFailed: boolean;
  onImageError: () => void;
  onImageLoad: () => void;
  onPress: () => void;
  renderRightAction: () => React.ReactElement;
}) => {
  const catConfig = categoryConfig[item.category];
  const categoryName = catConfig?.name || item.category;
  
  const imageUri = decryptedImageUri || item.thumbnailPath || item.filePath;
  const isWebImage = imageUri && (imageUri.startsWith('http') || imageUri.startsWith('data:'));
  const shouldShowImage = isWebImage && !hasImageFailed;
  
  return (
    <ScaleDecorator>
      <Swipeable renderRightActions={renderRightAction}>
        <TouchableOpacity
          style={[
            documentItemStyles.documentItem,
            isActive && documentItemStyles.documentItemDragging,
            isDragging && !isActive && documentItemStyles.documentItemFaded
          ]}
          onPress={onPress}
          onLongPress={drag}
          activeOpacity={0.7}
        >
          <View style={documentItemStyles.documentContent}>
            <View style={documentItemStyles.documentTextContainer}>
              <Text style={documentItemStyles.documentName}>{item.title}</Text>
              <Text style={documentItemStyles.documentType}>{categoryName}</Text>
              {isActive && (
                <Text style={documentItemStyles.dragHint}>Release to drop</Text>
              )}
            </View>
            <View style={documentItemStyles.documentImageContainer}>
              {shouldShowImage ? (
                <Image
                  source={{ uri: imageUri }}
                  style={documentItemStyles.documentImage}
                  resizeMode="cover"
                  onLoad={onImageLoad}
                  onError={onImageError}
                />
              ) : (
                <View style={[documentItemStyles.documentImagePlaceholder, { backgroundColor: `${catConfig?.color || '#6B7280'}20` }]}>
                  <Ionicons 
                    name={catConfig?.icon as any || 'document-text'} 
                    size={24} 
                    color={catConfig?.color || '#6B7280'} 
                  />
                </View>
              )}
            </View>
            {isActive && (
              <View style={documentItemStyles.dragHandle}>
                <Ionicons name="reorder-three" size={20} color="#9CA3AF" />
              </View>
            )}
          </View>
        </TouchableOpacity>
      </Swipeable>
    </ScaleDecorator>
  );
});

// Separate styles object for the memoized component to prevent re-renders
const documentItemStyles = StyleSheet.create({
  documentItem: {
    backgroundColor: '#000000',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 2,
  },
  documentItemDragging: {
    opacity: 0.9,
    transform: [{ scale: 1.02 }],
    borderColor: '#10B981',
    borderWidth: 2,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 8,
  },
  documentItemFaded: {
    opacity: 0.5,
  },
  documentContent: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  documentTextContainer: {
    flex: 1,
    marginRight: 12,
  },
  documentName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    textAlign: 'left',
    marginBottom: 4,
  },
  documentType: {
    fontSize: 12,
    fontWeight: '400',
    color: '#9CA3AF',
    textAlign: 'left',
    textTransform: 'capitalize',
  },
  dragHint: {
    fontSize: 10,
    fontWeight: '500',
    color: '#10B981',
    textAlign: 'left',
    marginTop: 2,
  },
  documentImageContainer: {
    width: 50,
    height: 50,
    borderRadius: 8,
    overflow: 'hidden',
  },
  documentImage: {
    width: 50,
    height: 50,
  },
  documentImagePlaceholder: {
    width: 50,
    height: 50,
    backgroundColor: '#1F2937',
    borderRadius: 8,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#374151',
    position: 'relative',
  },
  dragHandle: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingLeft: 12,
  },
});

const HomeScreen: React.FC = () => {
  const navigation = useNavigation();
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [decryptedImages, setDecryptedImages] = useState<Record<string, string | null>>({});
  const [failedImages, setFailedImages] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | 'all' | null>(null);
  const [loading, setLoading] = useState(true);
  const [isDragging, setIsDragging] = useState(false);

  const documentService = DocumentService.getInstance();

  const categories = [
    { key: 'all', name: 'All Documents', icon: 'folder-open', color: '#3B82F6' },
    { key: DocumentCategory.MEDICAL, name: 'Medical', icon: 'medical', color: '#EF4444' },
    { key: DocumentCategory.LEGAL, name: 'Legal', icon: 'document-text', color: '#F59E0B' },
    { key: DocumentCategory.FINANCIAL, name: 'Financial', icon: 'card', color: '#06B6D4' },
  ];

  useEffect(() => {
    loadDocuments();
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadDocuments();
    }, [])
  );

  useEffect(() => {
    filterDocuments();
  }, [documents, searchQuery, selectedCategory]);

  const loadDecryptedImages = useCallback(async (docs: Document[]) => {
    // Use batch processing with delays to prevent blocking the main thread
    const BATCH_SIZE = 3;
    const imageMap: Record<string, string | null> = {};
    
    for (let i = 0; i < docs.length; i += BATCH_SIZE) {
      const batch = docs.slice(i, i + BATCH_SIZE);
      
      // Process batch of images
      const batchPromises = batch.map(async (doc) => {
        try {
          const decryptedUri = await documentService.getDecryptedImageUri(doc);
          return { id: doc.id, uri: decryptedUri };
        } catch (error) {
          // Reduced logging for performance
          return { id: doc.id, uri: null };
        }
      });

      const batchResults = await Promise.all(batchPromises);
      batchResults.forEach(result => {
        imageMap[result.id] = result.uri;
      });
      
      // Update state after each batch to show progressive loading
      setDecryptedImages(prev => ({ ...prev, ...imageMap }));
      
      // Small delay between batches to prevent blocking
      if (i + BATCH_SIZE < docs.length) {
        await new Promise(resolve => setTimeout(resolve, 50));
      }
    }
  }, [documentService]);

  const loadDocuments = useCallback(async () => {
    try {
      await documentService.initialize();
      const docs = await documentService.getDocuments();
      setDocuments(docs);
      
      // Reset failed images when loading new documents
      setFailedImages(new Set());
      
      // Load decrypted images for all documents in background
      InteractionManager.runAfterInteractions(() => {
        loadDecryptedImages(docs);
      });
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading(false);
    }
  }, [documentService, loadDecryptedImages]);

  const filterDocuments = useCallback(() => {
    let filtered = [...documents];

    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter((doc) =>
        doc.title.toLowerCase().includes(query) ||
        doc.tags.some((tag) => tag.toLowerCase().includes(query))
      );
    }

    if (selectedCategory && selectedCategory !== 'all') {
      filtered = filtered.filter((doc) => doc.category === selectedCategory);
    }

    setFilteredDocuments(filtered);
  }, [documents, searchQuery, selectedCategory]);

  const handleHeaderLongPress = useCallback(async () => {
    setLoading(true);
    try {
      await documentService.clearAllDocumentsAndAddSamples();
      await loadDocuments();
    } catch (error) {
      console.error('Failed to reset sample data:', error);
    } finally {
      setLoading(false);
    }
  }, [documentService, loadDocuments]);

  // Memoize category configuration to prevent re-computations
  const categoryConfig = useMemo(() => {
    const config: Record<string, any> = {};
    categories.forEach(cat => {
      config[cat.key] = cat;
    });
    return config;
  }, []);

  const handleReorderDocuments = useCallback(async (data: Document[]) => {
    try {
      setFilteredDocuments(data);
      
      // If no filters are applied, update the main documents list as well
      if (!searchQuery && !selectedCategory) {
        setDocuments(data);
        // Save the new order to the database in background
        InteractionManager.runAfterInteractions(async () => {
          try {
            await documentService.reorderDocuments(data);
          } catch (error) {
            console.error('❌ Failed to save reorder:', error);
            // Silently revert to original order on error
            loadDocuments();
          }
        });
      }
    } catch (error) {
      console.error('❌ Failed to reorder documents:', error);
      // Revert to original order on error
      loadDocuments();
    }
  }, [searchQuery, selectedCategory, documentService, loadDocuments]);

  const handleDeleteDocument = useCallback(async (document: Document) => {
    Alert.alert(
      'Delete Document',
      `Are you sure you want to delete "${document.title}"? This action cannot be undone.`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await documentService.deleteDocument(document.id);
              await loadDocuments(); // Refresh the list
            } catch (error) {
              console.error('❌ Failed to delete document:', error);
              Alert.alert('Error', 'Failed to delete document. Please try again.');
            }
          },
        },
      ]
    );
  }, [documentService, loadDocuments]);

  const renderRightAction = useCallback((document: Document) => {
    return (
      <TouchableOpacity
        style={styles.deleteAction}
        onPress={() => handleDeleteDocument(document)}
        activeOpacity={0.7}
      >
        <Ionicons name="trash" size={24} color="white" />
        <Text style={styles.deleteActionText}>Delete</Text>
      </TouchableOpacity>
    );
  }, [handleDeleteDocument]);

  const renderCategoryFilter = useCallback(({ item }: { item: any }) => (
    <TouchableOpacity
      style={[
        styles.categoryFilter,
        selectedCategory === item.key && { backgroundColor: item.color },
      ]}
      onPress={() =>
        setSelectedCategory(selectedCategory === item.key ? null : item.key)
      }
    >
      <Ionicons
        name={item.icon as keyof typeof Ionicons.glyphMap}
        size={20}
        color={selectedCategory === item.key ? 'white' : item.color}
      />
      <Text
        style={[
          styles.categoryFilterText,
          selectedCategory === item.key && { color: 'white' },
        ]}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  ), [selectedCategory]);

  const renderDocument = useCallback(({ item, drag, isActive }: RenderItemParams<Document>) => {
    const decryptedImageUri = decryptedImages[item.id];
    const hasImageFailed = failedImages.has(item.id);
    
    const handleImageError = () => {
      setFailedImages(prev => new Set(prev).add(item.id));
    };
    
    const handleImageLoad = () => {
      setFailedImages(prev => {
        const newSet = new Set(prev);
        newSet.delete(item.id);
        return newSet;
      });
    };
    
    const handlePress = () => {
      (navigation as any).navigate('DocumentView', { documentId: item.id });
    };
    
    return (
      <DocumentItem
        item={item}
        drag={drag}
        isActive={isActive}
        isDragging={isDragging}
        categoryConfig={categoryConfig}
        decryptedImageUri={decryptedImageUri}
        hasImageFailed={hasImageFailed}
        onImageError={handleImageError}
        onImageLoad={handleImageLoad}
        onPress={handlePress}
        renderRightAction={() => renderRightAction(item)}
      />
    );
  }, [categoryConfig, decryptedImages, failedImages, isDragging, navigation, renderRightAction]);

  if (loading) {
    return (
      <View style={styles.container}>
        <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />
        <SafeAreaView style={styles.container}>
          <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading documents...</Text>
            </View>
          </LinearGradient>
        </SafeAreaView>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#000000" translucent={true} />
      <SafeAreaView style={styles.container}>
        <LinearGradient colors={['#000000', '#000000']} style={styles.gradient}>
          {/* Header */}
          <TouchableOpacity 
            style={styles.header} 
            onLongPress={handleHeaderLongPress}
            activeOpacity={0.9}
          >
            <View>
              <Text style={styles.headerTitle}>Documents</Text>
            </View>
          </TouchableOpacity>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#9CA3AF" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search documents..."
              placeholderTextColor="#6B7280"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#9CA3AF" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category Filters */}
        <View style={styles.filtersContainer}>
          <FlatList
            data={categories}
            renderItem={renderCategoryFilter}
            keyExtractor={(item) => item.key}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryFilters}
            removeClippedSubviews={true}
            maxToRenderPerBatch={3}
            windowSize={5}
          />
        </View>

        {/* Documents List */}
        <DraggableFlatList
          data={filteredDocuments}
          renderItem={renderDocument}
          keyExtractor={(item) => item.id}
          onDragBegin={() => {
            setIsDragging(true);
            // Haptic feedback for better UX (optional)
          }}
          onDragEnd={({ data }) => {
            setIsDragging(false);
            handleReorderDocuments(data);
          }}
          contentContainerStyle={styles.documentsList}
          showsVerticalScrollIndicator={false}
          removeClippedSubviews={true}
          maxToRenderPerBatch={5}
          windowSize={10}
          initialNumToRender={8}
          updateCellsBatchingPeriod={100}
          getItemLayout={(data, index) => ({
            length: 88, // Approximate item height
            offset: 88 * index,
            index,
          })}
          // Reduce render calls during drag
          scrollEventThrottle={100}
          // Optimize for performance
          legacyImplementation={false}
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={64} color="#9CA3AF" />
              <Text style={styles.emptyTitle}>No Documents Found</Text>
              <Text style={styles.emptyMessage}>
                {searchQuery || selectedCategory
                  ? 'Try adjusting your search or filters'
                  : 'Start by adding your first document'}
              </Text>
            </View>
          }
        />
      </LinearGradient>
    </SafeAreaView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: '700',
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  headerSubtitle: {
    fontSize: 16,
    color: '#FFFFFF',
    marginTop: 4,
    fontWeight: '500',
  },
  searchContainer: {
    paddingHorizontal: 20,
    paddingVertical: 10,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#FFFFFF',
    fontWeight: '400',
  },
  filtersContainer: {
    paddingVertical: 10,
  },
  categoryFilters: {
    paddingHorizontal: 16,
  },
  categoryFilter: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#000000',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginRight: 12,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  categoryFilterText: {
    marginLeft: 8,
    fontSize: 14,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  documentsList: {
    padding: 16,
    paddingBottom: 100,
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 60,
    backgroundColor: '#000000',
    borderRadius: 20,
    margin: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
    borderWidth: 1,
    borderColor: '#FFFFFF',
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#FFFFFF',
    marginTop: 16,
    marginBottom: 8,
  },
  emptyMessage: {
    fontSize: 16,
    color: '#FFFFFF',
    textAlign: 'center',
    paddingHorizontal: 32,
    lineHeight: 24,
    fontWeight: '400',
  },
  deleteAction: {
    backgroundColor: '#EF4444',
    justifyContent: 'center',
    alignItems: 'center',
    width: 80,
    height: '100%',
    marginVertical: 8,
    marginRight: 16,
    borderRadius: 12,
  },
  deleteActionText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    marginTop: 4,
  },
});

export default HomeScreen;
