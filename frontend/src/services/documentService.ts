import { apiClient } from '../api/client';
import { Document } from '../types';

export const documentService = {
  listDocuments: async (projectId: string, folder?: string): Promise<Document[]> => {
    const res = await apiClient.get<Document[]>(`/projects/${projectId}/documents`, {
      params: folder ? { folder } : {},
    });
    return res.data;
  },

  uploadDocument: async (
    projectId: string,
    title: string,
    folder: string,
    file: File
  ): Promise<Document> => {
    const formData = new FormData();
    formData.append('title', title);
    formData.append('folder', folder);
    formData.append('file', file);

    const res = await apiClient.post<Document>(`/projects/${projectId}/documents`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return res.data;
  },

  downloadUrl: (docId: string): string => {
    const token = localStorage.getItem('access_token');
    return `/api/documents/${docId}/download?token=${token}`;
  },
};
