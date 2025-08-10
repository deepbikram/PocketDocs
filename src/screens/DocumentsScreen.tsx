import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  SafeAreaView,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { DocumentCard } from '../components/DocumentCard';
import { Document, DocumentCategory, SearchFilters } from '../types';
import DocumentService from '../services/DocumentService';

const DocumentsScreen: React.FC = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<Document[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<DocumentCategory | null>(null);
  const [loading, setLoading] = useState(true);

  const documentService = DocumentService.getInstance();

  const categories = [
    { key: DocumentCategory.IDENTITY, name: 'Identity', icon: 'person-circle', color: '#3B82F6' },
    { key: DocumentCategory.TRAVEL, name: 'Travel', icon: 'airplane', color: '#10B981' },
    { key: DocumentCategory.EDUCATION, name: 'Education', icon: 'school', color: '#8B5CF6' },
    { key: DocumentCategory.MEDICAL, name: 'Medical', icon: 'medical', color: '#EF4444' },
    { key: DocumentCategory.LEGAL, name: 'Legal', icon: 'document-text', color: '#F59E0B' },
    { key: DocumentCategory.FINANCIAL, name: 'Financial', icon: 'card', color: '#06B6D4' },
  ];

  useEffect(() => {
    loadDocuments();
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, searchQuery, selectedCategory]);

  const loadDocuments = async () => {
    try {
      const docs = await documentService.getDocuments();
      setDocuments(docs);
    } catch (error) {
      console.error('Failed to load documents:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterDocuments = () => {
    let filtered = documents;

    if (selectedCategory) {
      filtered = filtered.filter(doc => doc.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(doc =>
        doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredDocuments(filtered);
  };

  const handleCategoryPress = (category: DocumentCategory) => {
    if (selectedCategory === category) {
      setSelectedCategory(null);
    } else {
      setSelectedCategory(category);
    }
  };

  const handleDocumentPress = (document: Document) => {
    // Navigate to document view
    console.log('Navigate to document:', document.id);
  };

  const renderCategoryItem = ({ item }: { item: typeof categories[0] }) => (
    <TouchableOpacity
      style={[
        styles.categoryItem,
        {
          backgroundColor: selectedCategory === item.key 
            ? `${item.color}20` 
            : 'rgba(255, 255, 255, 0.1)',
          borderColor: selectedCategory === item.key ? item.color : 'rgba(255, 255, 255, 0.2)',
        }
      ]}
      onPress={() => handleCategoryPress(item.key)}
    >
      <Ionicons
        name={item.icon as any}
        size={20}
        color={selectedCategory === item.key ? item.color : '#6B7280'}
      />
      <Text
        style={[
          styles.categoryText,
          { color: selectedCategory === item.key ? item.color : '#6B7280' }
        ]}
      >
        {item.name}
      </Text>
    </TouchableOpacity>
  );

  const renderDocumentItem = ({ item }: { item: Document }) => (
    <DocumentCard
      document={item}
      onPress={() => handleDocumentPress(item)}
    />
  );

  const renderEmptyState = () => (
    <View style={styles.emptyContainer}>
      <Ionicons name="folder-outline" size={64} color="#9CA3AF" />
      <Text style={styles.emptyTitle}>
        {searchQuery || selectedCategory ? 'No matches found' : 'No documents yet'}
      </Text>
      <Text style={styles.emptyMessage}>
        {searchQuery || selectedCategory
          ? 'Try adjusting your search or filters'
          : 'Start by adding your first document'}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <LinearGradient
        colors={['#3B82F6', '#1D4ED8']}
        style={styles.gradient}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Documents</Text>
          <Text style={styles.headerSubtitle}>
            {filteredDocuments.length} of {documents.length} documents
          </Text>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <View style={styles.searchBar}>
            <Ionicons name="search" size={20} color="#6B7280" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search documents..."
              placeholderTextColor="#9CA3AF"
              value={searchQuery}
              onChangeText={setSearchQuery}
            />
            {searchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setSearchQuery('')}>
                <Ionicons name="close-circle" size={20} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Category Filters */}
        <View style={styles.categoriesContainer}>
          <FlatList
            data={categories}
            renderItem={renderCategoryItem}
            keyExtractor={item => item.key}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoriesList}
          />
        </View>

        {/* Documents List */}
        <View style={styles.documentsContainer}>
          {loading ? (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>Loading documents...</Text>
            </View>
          ) : (
            <FlatList
              data={filteredDocuments}
              renderItem={renderDocumentItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.documentsList}
              ListEmptyComponent={renderEmptyState}
              showsVerticalScrollIndicator={false}
            />
          )}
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
    fontSize: 14,
  },
  searchContainer: {
    margin: 16,
    marginTop: 0,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  categoriesContainer: {
    marginBottom: 16,
  },
  categoriesList: {
    paddingHorizontal: 16,
  },
  categoryItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    marginRight: 8,
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    marginLeft: 6,
  },
  documentsContainer: {
    flex: 1,
    paddingHorizontal: 16,
  },
  documentsList: {
    paddingBottom: 100, // Space for tab bar
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: 'white',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyMessage: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
});

export default DocumentsScreen;
