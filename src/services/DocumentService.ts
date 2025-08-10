import * as FileSystem from 'expo-file-system';
import { Platform } from 'react-native';
// Conditionally import SQLite only on native platforms
const SQLite = Platform.OS !== 'web' ? require('expo-sqlite') : null;
import { Document, DocumentCategory, DocumentMetadata, SearchFilters, StorageStats } from '../types';

// Simple in-memory storage for web platform
interface DatabaseRow {
  id: string;
  title: string;
  category: string;
  filePath: string;
  thumbnailPath: string | null;
  metadata: string;
  tags: string;
  createdAt: number;
  updatedAt: number;
}

class DocumentService {
  private static instance: DocumentService;
  private db: any = null; // Use any type to handle both SQLite and in-memory storage
  private webDocuments: DatabaseRow[] = []; // In-memory storage for web

  private constructor() {
  }

  static getInstance(): DocumentService {
    if (!DocumentService.instance) {
      DocumentService.instance = new DocumentService();
    }
    return DocumentService.instance;
  }

  async initialize(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        // Use in-memory storage for web
        this.webDocuments = [];
        console.log('Web platform: Using in-memory document storage');
        // Add sample documents for testing
        await this.addSampleDocuments();
        // Skip SQLite initialization on web
        return;
      } else {
        // Initialize database for native platforms
        this.db = await SQLite.openDatabaseAsync('pocketdocs.db');
        
        // Create documents table
        await this.db.execAsync(`
          CREATE TABLE IF NOT EXISTS documents (
            id TEXT PRIMARY KEY,
            title TEXT NOT NULL,
            category TEXT NOT NULL,
            filePath TEXT NOT NULL,
            thumbnailPath TEXT,
            metadata TEXT NOT NULL,
            tags TEXT NOT NULL,
            createdAt INTEGER NOT NULL,
            updatedAt INTEGER NOT NULL
          );
          CREATE INDEX IF NOT EXISTS idx_category ON documents(category);
          CREATE INDEX IF NOT EXISTS idx_createdAt ON documents(createdAt);
        `);
        
        // Add sample documents for testing
        const existingDocs = await this.getDocuments();
        if (existingDocs.length === 0) {
          await this.addSampleDocuments();
        } else {
          console.log(`Found ${existingDocs.length} existing documents, skipping sample data`);
        }
      }

      // Create documents directory
      if ((Platform.OS as string) !== 'web' && FileSystem.documentDirectory) {
        const docsDir = `${FileSystem.documentDirectory}documents/`;
        const dirInfo = await FileSystem.getInfoAsync(docsDir);
        if (!dirInfo.exists) {
          await FileSystem.makeDirectoryAsync(docsDir, { intermediates: true });
        }
      }
    } catch (error) {
      console.error('DocumentService initialization failed:', error);
      throw new Error('Failed to initialize document service');
    }
  }

  async saveDocument(
    title: string,
    category: DocumentCategory,
    filePath: string,
    metadata: DocumentMetadata,
    tags: string[] = []
  ): Promise<Document> {
    try {
      const id = this.generateId();
      const now = Date.now();
      
      // Create document record
      const document: Document = {
        id,
        title,
        category,
        filePath,
        metadata,
        tags,
        createdAt: new Date(now),
        updatedAt: new Date(now),
      };

      if (Platform.OS === 'web') {
        // Save to in-memory storage for web
        const dbRow: DatabaseRow = {
          id: document.id,
          title: document.title,
          category: document.category,
          filePath: document.filePath,
          thumbnailPath: document.thumbnailPath || null,
          metadata: JSON.stringify(document.metadata),
          tags: JSON.stringify(document.tags),
          createdAt: now,
          updatedAt: now,
        };
        this.webDocuments.push(dbRow);
      } else {
        // Copy file to documents directory for native platforms
        if (!this.db) throw new Error('DocumentService not initialized');
        
        const newFilePath = `${FileSystem.documentDirectory}documents/${id}_${Date.now()}`;
        await FileSystem.copyAsync({ from: filePath, to: newFilePath });
        document.filePath = newFilePath;

        // Save to database
        await this.db.runAsync(
          `INSERT INTO documents (id, title, category, filePath, thumbnailPath, metadata, tags, createdAt, updatedAt) 
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            document.id,
            document.title,
            document.category,
            document.filePath,
            document.thumbnailPath || null,
            JSON.stringify(document.metadata),
            JSON.stringify(document.tags),
            now,
            now,
          ]
        );
      }

      return document;
    } catch (error) {
      console.error('Failed to save document:', error);
      throw new Error('Failed to save document');
    }
  }

  async getDocuments(filters?: SearchFilters): Promise<Document[]> {
    try {
      if (Platform.OS === 'web') {
        // Use in-memory storage for web
        let filtered = this.webDocuments;
        
        if (filters?.category) {
          filtered = filtered.filter(doc => doc.category === filters.category);
        }

        if (filters?.expiringSoon) {
          const thirtyDaysFromNow = Date.now() + (30 * 24 * 60 * 60 * 1000);
          filtered = filtered.filter(doc => {
            const metadata = JSON.parse(doc.metadata);
            return metadata.expirationDate && new Date(metadata.expirationDate).getTime() <= thirtyDaysFromNow;
          });
        }

        return filtered
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map(row => this.mapRowToDocument(row));
      } else {
        // Use SQLite for native platforms
        if (!this.db) throw new Error('DocumentService not initialized');

        let query = 'SELECT * FROM documents';
        const params: any[] = [];

        if (filters) {
          const conditions: string[] = [];
          
          if (filters.category) {
            conditions.push('category = ?');
            params.push(filters.category);
          }

          if (filters.expiringSoon) {
            const thirtyDaysFromNow = Date.now() + (30 * 24 * 60 * 60 * 1000);
            conditions.push('JSON_EXTRACT(metadata, "$.expirationDate") <= ?');
            params.push(thirtyDaysFromNow);
          }

          if (conditions.length > 0) {
            query += ' WHERE ' + conditions.join(' AND ');
          }
        }

        query += ' ORDER BY updatedAt DESC';
        const result = await this.db.getAllAsync(query, params);
        return result.map((row: DatabaseRow) => this.mapRowToDocument(row));
      }
    } catch (error) {
      console.error('Failed to get documents:', error);
      throw new Error('Failed to retrieve documents');
    }
  }

  async getDocumentById(id: string): Promise<Document | null> {
    try {
      if (Platform.OS === 'web') {
        const row = this.webDocuments.find(doc => doc.id === id);
        return row ? this.mapRowToDocument(row) : null;
      } else {
        if (!this.db) throw new Error('DocumentService not initialized');
        const result = await this.db.getFirstAsync('SELECT * FROM documents WHERE id = ?', [id]);
        return result ? this.mapRowToDocument(result as DatabaseRow) : null;
      }
    } catch (error) {
      console.error('Failed to get document by ID:', error);
      return null;
    }
  }

  async deleteDocument(id: string): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        const index = this.webDocuments.findIndex(doc => doc.id === id);
        if (index !== -1) {
          this.webDocuments.splice(index, 1);
        }
      } else {
        if (!this.db) throw new Error('DocumentService not initialized');
        
        // Get document first
        const document = await this.getDocumentById(id);
        if (!document) {
          throw new Error('Document not found');
        }

        // Delete file
        await FileSystem.deleteAsync(document.filePath, { idempotent: true });
        
        // Delete thumbnail if exists
        if (document.thumbnailPath) {
          await FileSystem.deleteAsync(document.thumbnailPath, { idempotent: true });
        }

        // Delete from database
        await this.db.runAsync('DELETE FROM documents WHERE id = ?', [id]);
      }
    } catch (error) {
      console.error('Failed to delete document:', error);
      throw new Error('Failed to delete document');
    }
  }

  async searchDocuments(query: string): Promise<Document[]> {
    try {
      if (Platform.OS === 'web') {
        const filtered = this.webDocuments.filter(doc =>
          doc.title.toLowerCase().includes(query.toLowerCase()) ||
          doc.tags.toLowerCase().includes(query.toLowerCase())
        );

        return filtered
          .sort((a, b) => b.updatedAt - a.updatedAt)
          .map(row => this.mapRowToDocument(row));
      } else {
        if (!this.db) throw new Error('DocumentService not initialized');

        const result = await this.db.getAllAsync(
          `SELECT * FROM documents 
           WHERE title LIKE ? OR tags LIKE ?
           ORDER BY updatedAt DESC`,
          [`%${query}%`, `%${query}%`]
        );

        return result.map((row: DatabaseRow) => this.mapRowToDocument(row));
      }
    } catch (error) {
      console.error('Failed to search documents:', error);
      throw new Error('Failed to search documents');
    }
  }

  async getStorageStats(): Promise<StorageStats> {
    try {
      if (Platform.OS === 'web') {
        const categoryBreakdown: Record<DocumentCategory, number> = {
          [DocumentCategory.IDENTITY]: 0,
          [DocumentCategory.TRAVEL]: 0,
          [DocumentCategory.EDUCATION]: 0,
          [DocumentCategory.MEDICAL]: 0,
          [DocumentCategory.LEGAL]: 0,
          [DocumentCategory.FINANCIAL]: 0,
        };

        this.webDocuments.forEach(doc => {
          const category = doc.category as DocumentCategory;
          if (categoryBreakdown[category] !== undefined) {
            categoryBreakdown[category]++;
          }
        });

        return {
          totalDocuments: this.webDocuments.length,
          totalSize: 0, // Simplified for web
          categoryBreakdown,
        };
      } else {
        if (!this.db) throw new Error('DocumentService not initialized');

        const result = await this.db.getAllAsync(
          'SELECT category, COUNT(*) as count FROM documents GROUP BY category'
        );

        const categoryBreakdown: Record<DocumentCategory, number> = {
          [DocumentCategory.IDENTITY]: 0,
          [DocumentCategory.TRAVEL]: 0,
          [DocumentCategory.EDUCATION]: 0,
          [DocumentCategory.MEDICAL]: 0,
          [DocumentCategory.LEGAL]: 0,
          [DocumentCategory.FINANCIAL]: 0,
        };

        let totalDocuments = 0;
        result.forEach((row: any) => {
          const category = row.category as DocumentCategory;
          const count = row.count as number;
          categoryBreakdown[category] = count;
          totalDocuments += count;
        });

        // Calculate total size
        const docsDir = `${FileSystem.documentDirectory}documents/`;
        const files = await FileSystem.readDirectoryAsync(docsDir);
        let totalSize = 0;

        for (const file of files) {
          const fileInfo = await FileSystem.getInfoAsync(`${docsDir}${file}`);
          if (fileInfo.exists && fileInfo.size) {
            totalSize += fileInfo.size;
          }
        }

        return {
          totalDocuments,
          totalSize,
          categoryBreakdown,
        };
      }
    } catch (error) {
      console.error('Failed to get storage stats:', error);
      throw new Error('Failed to get storage statistics');
    }
  }

  private mapRowToDocument(row: DatabaseRow): Document {
    return {
      id: row.id,
      title: row.title,
      category: row.category as DocumentCategory,
      filePath: row.filePath,
      thumbnailPath: row.thumbnailPath || undefined,
      metadata: JSON.parse(row.metadata),
      tags: JSON.parse(row.tags),
      createdAt: new Date(row.createdAt),
      updatedAt: new Date(row.updatedAt),
    };
  }

  private generateId(): string {
    return Date.now().toString() + Math.random().toString(36).substr(2, 9);
  }

  private async addSampleDocuments(): Promise<void> {
    try {
      const now = Date.now();
      const sampleDocs: DatabaseRow[] = [
        {
          id: 'sample-1',
          title: 'Passport',
          category: DocumentCategory.TRAVEL,
          filePath: 'https://picsum.photos/150/200?random=1',
          thumbnailPath: null,
          metadata: JSON.stringify({
            expirationDate: new Date(2030, 5, 15).toISOString(),
            issuer: 'Government',
            documentNumber: 'P123456789',
            description: 'Travel passport document',
            fileSize: 2048,
            mimeType: 'image/jpeg',
          }),
          tags: JSON.stringify(['travel', 'id', 'official']),
          createdAt: now - 86400000, // 1 day ago
          updatedAt: now - 86400000,
        },
        {
          id: 'sample-2',
          title: 'Driver License',
          category: DocumentCategory.IDENTITY,
          filePath: 'https://picsum.photos/150/100?random=2',
          thumbnailPath: null,
          metadata: JSON.stringify({
            expirationDate: new Date(2028, 11, 31).toISOString(),
            issuer: 'DMV',
            documentNumber: 'DL987654321',
            description: 'Driver license document',
            fileSize: 1536,
            mimeType: 'image/jpeg',
          }),
          tags: JSON.stringify(['identity', 'driving', 'official']),
          createdAt: now - 172800000, // 2 days ago
          updatedAt: now - 172800000,
        },
        {
          id: 'sample-3',
          title: 'University Degree',
          category: DocumentCategory.EDUCATION,
          filePath: 'https://picsum.photos/200/150?random=3',
          thumbnailPath: null,
          metadata: JSON.stringify({
            issuer: 'University of Technology',
            documentNumber: 'DEG-2023-001',
            description: 'Bachelor of Science degree',
            fileSize: 3072,
            mimeType: 'image/jpeg',
          }),
          tags: JSON.stringify(['education', 'degree', 'university']),
          createdAt: now - 259200000, // 3 days ago
          updatedAt: now - 259200000,
        },
        {
          id: 'sample-4',
          title: 'Medical Insurance',
          category: DocumentCategory.MEDICAL,
          filePath: 'https://picsum.photos/150/150?random=4',
          thumbnailPath: null,
          metadata: JSON.stringify({
            expirationDate: new Date(2025, 11, 31).toISOString(),
            issuer: 'Health Insurance Co.',
            documentNumber: 'MED-2024-789',
            description: 'Health insurance policy',
            fileSize: 1024,
            mimeType: 'image/jpeg',
          }),
          tags: JSON.stringify(['medical', 'insurance', 'health']),
          createdAt: now - 345600000, // 4 days ago
          updatedAt: now - 345600000,
        },
      ];

      if (Platform.OS === 'web') {
        this.webDocuments.push(...sampleDocs);
      } else {
        // Add to SQLite database
        for (const doc of sampleDocs) {
          await this.db.runAsync(
            `INSERT OR IGNORE INTO documents (id, title, category, filePath, thumbnailPath, metadata, tags, createdAt, updatedAt) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [doc.id, doc.title, doc.category, doc.filePath, doc.thumbnailPath, doc.metadata, doc.tags, doc.createdAt, doc.updatedAt]
          );
        }
      }
      
      console.log('Sample documents added successfully with image URLs');
    } catch (error) {
      console.error('Failed to add sample documents:', error);
    }
  }

  async getDecryptedImageUri(document: Document): Promise<string | null> {
    try {
      // If it's already a web URL, return as-is
      if (document.filePath.startsWith('http') || document.filePath.startsWith('data:')) {
        return document.filePath;
      }

      // For local files, read as base64 and return as data URI
      const fileInfo = await FileSystem.getInfoAsync(document.filePath);
      if (fileInfo.exists) {
        const base64Data = await FileSystem.readAsStringAsync(document.filePath, {
          encoding: FileSystem.EncodingType.Base64,
        });
        const mimeType = document.metadata.mimeType || 'image/jpeg';
        return `data:${mimeType};base64,${base64Data}`;
      }

      return null;
    } catch (error) {
      // Reduced logging for performance
      return null;
    }
  }

  async clearAllDocumentsAndAddSamples(): Promise<void> {
    try {
      if (Platform.OS === 'web') {
        this.webDocuments = [];
      } else {
        await this.db.runAsync('DELETE FROM documents');
      }
      
      await this.addSampleDocuments();
      console.log('All documents cleared and sample documents added');
    } catch (error) {
      console.error('Failed to clear and add sample documents:', error);
    }
  }

  async reorderDocuments(reorderedDocuments: Document[]): Promise<void> {
    try {
      const now = Date.now();
      
      if (Platform.OS === 'web') {
        // Update the order by changing updatedAt timestamps
        for (let i = 0; i < reorderedDocuments.length; i++) {
          const doc = reorderedDocuments[i];
          const docIndex = this.webDocuments.findIndex(d => d.id === doc.id);
          if (docIndex !== -1) {
            // Use descending order (newest first) but with small increments to maintain order
            this.webDocuments[docIndex].updatedAt = now - (i * 1000);
          }
        }
      } else {
        if (!this.db) throw new Error('DocumentService not initialized');
        
        // Use batch updates for better performance
        await this.db.execAsync('BEGIN TRANSACTION');
        try {
          for (let i = 0; i < reorderedDocuments.length; i++) {
            const doc = reorderedDocuments[i];
            // Use descending order (newest first) but with small increments to maintain order
            const newUpdatedAt = now - (i * 1000);
            await this.db.runAsync(
              'UPDATE documents SET updatedAt = ? WHERE id = ?',
              [newUpdatedAt, doc.id]
            );
          }
          await this.db.execAsync('COMMIT');
        } catch (error) {
          await this.db.execAsync('ROLLBACK');
          throw error;
        }
      }
    } catch (error) {
      console.error('Failed to reorder documents:', error);
      throw new Error('Failed to reorder documents');
    }
  }
}

export default DocumentService;
