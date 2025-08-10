export interface Document {
  id: string;
  title: string;
  category: DocumentCategory;
  filePath: string;
  thumbnailPath?: string;
  metadata: DocumentMetadata;
  tags: string[];
  createdAt: Date;
  updatedAt: Date;
}

export interface DocumentMetadata {
  expirationDate?: Date;
  issuer?: string;
  documentNumber?: string;
  description?: string;
  fileSize: number;
  mimeType: string;
}

export enum DocumentCategory {
  IDENTITY = 'identity',
  TRAVEL = 'travel',
  EDUCATION = 'education',
  MEDICAL = 'medical',
  LEGAL = 'legal',
  FINANCIAL = 'financial',
}

export interface CategoryConfig {
  name: string;
  color: string;
  icon: string;
  description: string;
}

export interface SearchFilters {
  category?: DocumentCategory;
  tags?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  expiringSoon?: boolean;
}

export interface StorageStats {
  totalDocuments: number;
  totalSize: number;
  categoryBreakdown: Record<DocumentCategory, number>;
}
