import { useState, useEffect, useCallback } from 'react';
import { Document, SearchFilters, StorageStats } from '../types';
import DocumentService from '../services/DocumentService';

export const useDocuments = () => {
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const documentService = DocumentService.getInstance();

  const loadDocuments = useCallback(async (filters?: SearchFilters) => {
    try {
      setLoading(true);
      setError(null);
      const docs = await documentService.getDocuments(filters);
      setDocuments(docs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load documents');
      console.error('Error loading documents:', err);
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const searchDocuments = useCallback(async (query: string) => {
    try {
      setLoading(true);
      setError(null);
      const docs = await documentService.searchDocuments(query);
      setDocuments(docs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search documents');
      console.error('Error searching documents:', err);
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  const deleteDocument = useCallback(async (id: string) => {
    try {
      await documentService.deleteDocument(id);
      setDocuments(prev => prev.filter(doc => doc.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete document');
      console.error('Error deleting document:', err);
      throw err;
    }
  }, [documentService]);

  const refreshDocuments = useCallback(() => {
    loadDocuments();
  }, [loadDocuments]);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  return {
    documents,
    loading,
    error,
    loadDocuments,
    searchDocuments,
    deleteDocument,
    refreshDocuments,
  };
};

export const useStorageStats = () => {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const documentService = DocumentService.getInstance();

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const storageStats = await documentService.getStorageStats();
      setStats(storageStats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load storage stats');
      console.error('Error loading storage stats:', err);
    } finally {
      setLoading(false);
    }
  }, [documentService]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return {
    stats,
    loading,
    error,
    refreshStats: loadStats,
  };
};
