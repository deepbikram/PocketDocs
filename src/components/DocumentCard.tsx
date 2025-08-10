import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Document, DocumentCategory } from '../types';

interface DocumentCardProps {
  document: Document;
  onPress: () => void;
  onLongPress?: () => void;
}

const categoryIcons: Record<DocumentCategory, keyof typeof Ionicons.glyphMap> = {
  [DocumentCategory.IDENTITY]: 'person-circle',
  [DocumentCategory.TRAVEL]: 'airplane',
  [DocumentCategory.EDUCATION]: 'school',
  [DocumentCategory.MEDICAL]: 'medical',
  [DocumentCategory.LEGAL]: 'document-text',
  [DocumentCategory.FINANCIAL]: 'card',
};

const categoryColors: Record<DocumentCategory, string> = {
  [DocumentCategory.IDENTITY]: '#3B82F6', // Blue
  [DocumentCategory.TRAVEL]: '#10B981', // Green
  [DocumentCategory.EDUCATION]: '#8B5CF6', // Purple
  [DocumentCategory.MEDICAL]: '#EF4444', // Red
  [DocumentCategory.LEGAL]: '#F59E0B', // Orange
  [DocumentCategory.FINANCIAL]: '#06B6D4', // Cyan
};

export const DocumentCard: React.FC<DocumentCardProps> = ({
  document,
  onPress,
  onLongPress,
}) => {
  const isExpiringSoon = document.metadata.expirationDate && 
    document.metadata.expirationDate.getTime() - Date.now() < 30 * 24 * 60 * 60 * 1000;

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const categoryColor = categoryColors[document.category];

  return (
    <TouchableOpacity
      onPress={onPress}
      onLongPress={onLongPress}
      activeOpacity={0.7}
      style={styles.container}
    >
      <View style={styles.card}>
        <View style={styles.content}>
          <View style={styles.header}>
            <View style={[styles.iconContainer, { backgroundColor: categoryColors[document.category] }]}>
              <Ionicons
                name={categoryIcons[document.category]}
                size={24}
                color="white"
              />
            </View>
            <View style={styles.headerText}>
              <Text style={styles.title} numberOfLines={2}>
                {document.title}
              </Text>
              <Text style={styles.category}>
                {document.category.charAt(0).toUpperCase() + document.category.slice(1)}
              </Text>
            </View>
            {isExpiringSoon && (
              <View style={styles.warningBadge}>
                <Ionicons name="warning" size={16} color="#F59E0B" />
              </View>
            )}
          </View>

          <View style={styles.metadata}>
            <Text style={styles.date}>
              Added {formatDate(document.createdAt)}
            </Text>
            {document.metadata.expirationDate && (
              <Text style={[styles.expiry, isExpiringSoon && styles.expiryWarning]}>
                Expires {formatDate(document.metadata.expirationDate)}
              </Text>
            )}
          </View>

          {document.tags.length > 0 && (
            <View style={styles.tagsContainer}>
              {document.tags.slice(0, 3).map((tag, index) => (
                <View key={index} style={styles.tag}>
                  <Text style={styles.tagText}>{tag}</Text>
                </View>
              ))}
              {document.tags.length > 3 && (
                <Text style={styles.moreTagsText}>+{document.tags.length - 3}</Text>
              )}
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  card: {
    backgroundColor: '#000000',
    borderRadius: 16,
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
  content: {
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  headerText: {
    flex: 1,
    marginRight: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 4,
    lineHeight: 22,
  },
  category: {
    fontSize: 14,
    color: '#FFFFFF',
    textTransform: 'capitalize',
  },
  warningBadge: {
    padding: 4,
  },
  metadata: {
    marginBottom: 12,
  },
  date: {
    fontSize: 13,
    color: '#FFFFFF',
    marginBottom: 4,
  },
  expiry: {
    fontSize: 13,
    color: '#FFFFFF',
  },
  expiryWarning: {
    color: '#F59E0B',
    fontWeight: '600',
  },
  tagsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  tag: {
    backgroundColor: '#4B5563',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 6,
    marginBottom: 4,
  },
  tagText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '500',
  },
  moreTagsText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontStyle: 'italic',
  },
});
