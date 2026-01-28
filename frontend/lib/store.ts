import { create } from 'zustand';
import { persist } from 'zustand/middleware';

// Types
export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  main_file?: string;
  createdAt: string;
  updatedAt: string;
  ownerId: string;
  collaborators: string[];
}

export interface ProjectFile {
  id: string;
  name: string;
  path: string;
  content: string;
  type: 'tex' | 'bib' | 'image' | 'other';
  projectId: string;
}

// Auth Store
interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  login: (user: User, token: string) => void;
  logout: () => void;
  updateUser: (user: Partial<User>) => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      updateUser: (updates) =>
        set((state) => ({
          user: state.user ? { ...state.user, ...updates } : null,
        })),
    }),
    {
      name: 'openprism-auth',
    }
  )
);

// Editor Store
interface EditorState {
  // Current project
  currentProject: Project | null;
  currentFile: ProjectFile | null;
  files: ProjectFile[];
  
  // Editor state
  content: string;
  isDirty: boolean;
  
  // Compilation
  isCompiling: boolean;
  pdfUrl: string | null;
  compileError: string | null;
  
  // AI
  aiPanelOpen: boolean;
  
  // Actions
  setCurrentProject: (project: Project | null) => void;
  setCurrentFile: (file: ProjectFile | null) => void;
  setFiles: (files: ProjectFile[]) => void;
  setContent: (content: string) => void;
  setIsDirty: (isDirty: boolean) => void;
  setCompiling: (isCompiling: boolean) => void;
  setPdfUrl: (url: string | null) => void;
  setCompileError: (error: string | null) => void;
  toggleAiPanel: () => void;
}

export const useEditorStore = create<EditorState>((set) => ({
  currentProject: null,
  currentFile: null,
  files: [],
  content: '',
  isDirty: false,
  isCompiling: false,
  pdfUrl: null,
  compileError: null,
  aiPanelOpen: false,
  
  setCurrentProject: (project) => set({ currentProject: project }),
  setCurrentFile: (file) => set({ currentFile: file, content: file?.content || '' }),
  setFiles: (files) => set({ files }),
  setContent: (content) => set({ content, isDirty: true }),
  setIsDirty: (isDirty) => set({ isDirty }),
  setCompiling: (isCompiling) => set({ isCompiling }),
  setPdfUrl: (pdfUrl) => set({ pdfUrl }),
  setCompileError: (compileError) => set({ compileError }),
  toggleAiPanel: () => set((state) => ({ aiPanelOpen: !state.aiPanelOpen })),
}));

// UI Store
interface UIState {
  sidebarOpen: boolean;
  sidebarWidth: number;
  previewWidth: number;
  theme: 'light' | 'dark' | 'system';
  toggleSidebar: () => void;
  setSidebarWidth: (width: number) => void;
  setPreviewWidth: (width: number) => void;
  setTheme: (theme: 'light' | 'dark' | 'system') => void;
}

export const useUIStore = create<UIState>()(
  persist(
    (set) => ({
      sidebarOpen: true,
      sidebarWidth: 240,
      previewWidth: 50,
      theme: 'system',
      toggleSidebar: () => set((state) => ({ sidebarOpen: !state.sidebarOpen })),
      setSidebarWidth: (width) => set({ sidebarWidth: width }),
      setPreviewWidth: (width) => set({ previewWidth: width }),
      setTheme: (theme) => set({ theme }),
    }),
    {
      name: 'openprism-ui',
    }
  )
);
