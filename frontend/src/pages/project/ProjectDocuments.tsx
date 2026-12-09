import React, { useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  FolderOpen,
  UploadCloud,
  FileText,
  FileCode,
  FileArchive,
  Download,
  Clock,
  User as UserIcon,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
} from 'lucide-react';
import { documentService } from '../../services/documentService';
import { Document } from '../../types';

const FOLDERS = ['All', 'Documentation', 'Architecture', 'Code', 'Reports', 'Presentations', 'Other'];

export const ProjectDocuments: React.FC = () => {
  const { projectId } = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();

  const [activeFolder, setActiveFolder] = useState<string>('All');
  const [showUploadModal, setShowUploadModal] = useState<boolean>(false);
  const [title, setTitle] = useState('');
  const [folder, setFolder] = useState('Documentation');
  const [file, setFile] = useState<File | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const { data: documents = [], isLoading } = useQuery({
    queryKey: ['project-documents', projectId, activeFolder],
    queryFn: () =>
      documentService.listDocuments(
        projectId!,
        activeFolder === 'All' ? undefined : activeFolder
      ),
    enabled: !!projectId,
  });

  const uploadMutation = useMutation({
    mutationFn: async () => {
      if (!projectId || !file || !title.trim()) {
        throw new Error('Title and file are required.');
      }
      return documentService.uploadDocument(projectId, title, folder, file);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['project-documents', projectId] });
      setShowUploadModal(false);
      setTitle('');
      setFile(null);
      setUploadError(null);
    },
    onError: (err: any) => {
      setUploadError(err.response?.data?.detail || err.message || 'Upload failed.');
    },
  });

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const getFileIcon = (mime: string) => {
    if (mime.includes('pdf') || mime.includes('word') || mime.includes('document')) {
      return <FileText className="w-5 h-5 text-rose-400" />;
    }
    if (mime.includes('json') || mime.includes('javascript') || mime.includes('python')) {
      return <FileCode className="w-5 h-5 text-amber-400" />;
    }
    if (mime.includes('zip') || mime.includes('compressed')) {
      return <FileArchive className="w-5 h-5 text-indigo-400" />;
    }
    return <FileText className="w-5 h-5 text-brand-400" />;
  };

  return (
    <div className="space-y-6">
      {/* Top action bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FolderOpen className="w-5 h-5 text-brand-400" />
            Project Artifacts & Document Repository
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Centralized document storage indexed for RAG vector search, verification, and supervisor review.
          </p>
        </div>

        <button
          onClick={() => setShowUploadModal(true)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-md shadow-brand-500/20 transition"
        >
          <Plus className="w-4 h-4" /> Upload Document
        </button>
      </div>

      {/* Folder Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {FOLDERS.map((f) => (
          <button
            key={f}
            onClick={() => setActiveFolder(f)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition ${
              activeFolder === f
                ? 'bg-slate-800 text-white font-semibold border border-slate-700'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900 border border-transparent'
            }`}
          >
            {f}
          </button>
        ))}
      </div>

      {/* Documents Grid / Table */}
      {isLoading ? (
        <div className="flex h-48 items-center justify-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500" />
        </div>
      ) : documents.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-950/40 p-12 text-center">
          <FolderOpen className="w-12 h-12 text-slate-600 mx-auto mb-3" />
          <h4 className="text-sm font-semibold text-slate-300">No documents in this folder</h4>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Upload system architecture diagrams, project reports, IEEE specifications, or presentation slides.
          </p>
          <button
            onClick={() => setShowUploadModal(true)}
            className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-brand-400 hover:underline"
          >
            <UploadCloud className="w-4 h-4" /> Upload first file
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {documents.map((doc: Document) => (
            <div
              key={doc.id}
              className="rounded-xl border border-slate-800 bg-slate-950 p-4 hover:border-slate-700 transition flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                      {getFileIcon(doc.mime_type)}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-white line-clamp-1" title={doc.title}>
                        {doc.title}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5 truncate max-w-[180px]">
                        {doc.file_name}
                      </p>
                    </div>
                  </div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-900 text-brand-400 border border-slate-800">
                    {doc.folder}
                  </span>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-900 flex items-center justify-between text-[11px] text-slate-400 font-mono">
                  <span>Size: {formatFileSize(doc.file_size)}</span>
                  <span>v{doc.version || 1}</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-900/80 flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <UserIcon className="w-3 h-3 text-slate-500" />
                  <span className="truncate max-w-[120px]">{doc.uploaded_by?.full_name || 'Team Member'}</span>
                </div>

                <a
                  href={documentService.downloadUrl(doc.id)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition"
                  title="Download File"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download</span>
                </a>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Upload Modal */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-950 p-6 shadow-2xl relative">
            <button
              onClick={() => setShowUploadModal(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-base font-bold text-white flex items-center gap-2 mb-1">
              <UploadCloud className="w-5 h-5 text-brand-400" />
              Upload Project Artifact
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Files are securely stored and indexed for RAG contextual AI retrieval.
            </p>

            {uploadError && (
              <div className="mb-4 rounded-lg border border-rose-500/30 bg-rose-500/10 p-3 flex items-center gap-2 text-xs text-rose-300">
                <AlertCircle className="w-4 h-4 flex-shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                uploadMutation.mutate();
              }}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Document Title *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Software Requirements Specification"
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white placeholder-slate-500 focus:border-brand-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Folder Category</label>
                <select
                  value={folder}
                  onChange={(e) => setFolder(e.target.value)}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-3 py-2 text-xs text-white focus:border-brand-500 focus:outline-none"
                >
                  {FOLDERS.filter((f) => f !== 'All').map((f) => (
                    <option key={f} value={f}>
                      {f}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">File Attachment *</label>
                <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-4 text-center">
                  <input
                    type="file"
                    required
                    onChange={(e) => setFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-400 file:mr-3 file:py-1 file:px-3 file:rounded-md file:border-0 file:text-xs file:font-semibold file:bg-brand-600 file:text-white hover:file:bg-brand-500 cursor-pointer"
                  />
                  {file && (
                    <p className="text-[11px] text-emerald-400 font-mono mt-2">
                      Selected: {file.name} ({formatFileSize(file.size)})
                    </p>
                  )}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
                  className="px-3 py-1.5 rounded-lg border border-slate-800 text-xs font-medium text-slate-300 hover:bg-slate-900"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={uploadMutation.isPending}
                  className="px-4 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 disabled:opacity-50 text-white text-xs font-semibold shadow-md shadow-brand-500/20"
                >
                  {uploadMutation.isPending ? 'Uploading...' : 'Confirm Upload'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
