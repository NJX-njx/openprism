'use client';

import { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuthStore, useEditorStore, useUIStore } from '@/lib/store';
import { EditorSidebar } from '@/components/editor/EditorSidebar';
import { EditorToolbar } from '@/components/editor/EditorToolbar';
import { LatexEditor } from '@/components/editor/LatexEditor';
import { PdfPreview } from '@/components/editor/PdfPreview';
import { RightPanel } from '@/components/editor/RightPanel';
import { AIChatPanel } from '@/components/editor/AIChatPanel';
import { SettingsModal } from '@/components/editor/SettingsModal';

export default function EditorPage() {
  const params = useParams();
  const router = useRouter();
  const projectId = params.projectId as string;

  const { token, isAuthenticated } = useAuthStore();
  const {
    currentProject,
    setCurrentProject,
    currentFile,
    setCurrentFile,
    files,
    setFiles,
    content,
    setContent,
    isCompiling,
    setCompiling,
    pdfUrl,
    setPdfUrl,
    compileError,
    setCompileError,
  } = useEditorStore();
  const { sidebarOpen } = useUIStore();

  const [isLoading, setIsLoading] = useState(true);
  const [showSettings, setShowSettings] = useState(false);
  const [rightPanelOpen, setRightPanelOpen] = useState(false);
  const [rightPanelTab, setRightPanelTab] = useState<'info' | 'comments' | 'logs'>('info');
  const [logs, setLogs] = useState<Array<{ type: 'error' | 'warning'; message: string; file?: string }>>([]);

  // Check auth
  useEffect(() => {
    if (!isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, router]);

  // Load project
  useEffect(() => {
    if (!projectId || !token) return;
    loadProject();
  }, [projectId, token]);

  const loadProject = async () => {
    try {
      // Fetch project info
      const projectRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/projects/${projectId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (!projectRes.ok) {
        router.push('/dashboard');
        return;
      }

      const project = await projectRes.json();
      setCurrentProject(project);

      // Fetch project files
      const filesRes = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/v1/files/project/${projectId}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );

      if (filesRes.ok) {
        const filesData = await filesRes.json();
        setFiles(filesData);

        // Open main.tex by default
        const mainFile = filesData.find((f: any) => f.name === 'main.tex');
        if (mainFile) {
          setCurrentFile(mainFile);
          setContent(mainFile.content || '');
        }
      }
    } catch (err) {
      console.error('Failed to load project:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Save file
  const saveFile = useCallback(async () => {
    if (!currentFile || !token) return;

    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/files/${currentFile.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ content }),
      });
    } catch (err) {
      console.error('Failed to save file:', err);
    }
  }, [currentFile, content, token]);

  // Auto-save
  useEffect(() => {
    const timer = setTimeout(() => {
      saveFile();
    }, 2000);
    return () => clearTimeout(timer);
  }, [content, saveFile]);

  // Compile
  const handleCompile = async () => {
    if (!projectId || !token) return;

    setCompiling(true);
    setCompileError(null);
    setLogs([]);

    // Save before compile
    await saveFile();

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/v1/compile/`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          project_id: projectId,
          main_file: currentProject?.main_file || 'main.tex',
        }),
      });

      const data = await res.json();

      if (data.success) {
        setPdfUrl(data.pdf_url);
        if (data.log) {
          // Parse warnings from log
          const warnings = parseLatexLog(data.log);
          setLogs(warnings);
        }
      } else {
        setCompileError(data.error);
        if (data.error) {
          setLogs([{ type: 'error', message: data.error }]);
        }
      }
    } catch (err) {
      setCompileError('Compilation request failed');
    } finally {
      setCompiling(false);
    }
  };

  // Parse LaTeX log for warnings/errors
  const parseLatexLog = (log: string) => {
    const issues: Array<{ type: 'error' | 'warning'; message: string; file?: string }> = [];
    const lines = log.split('\n');

    for (const line of lines) {
      if (line.includes('Warning:') || line.includes('warning:')) {
        issues.push({ type: 'warning', message: line.trim() });
      } else if (line.includes('Error:') || line.includes('error:') || line.includes('!')) {
        issues.push({ type: 'error', message: line.trim() });
      }
    }

    return issues;
  };

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 's') {
        e.preventDefault();
        saveFile();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
        e.preventDefault();
        handleCompile();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [saveFile, handleCompile]);

  if (isLoading) {
    return (
      <div className="h-screen bg-gray-950 flex items-center justify-center">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-gray-400 mt-4">Loading project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-screen bg-gray-950 flex flex-col overflow-hidden">
      {/* Toolbar */}
      <EditorToolbar
        projectName={currentProject?.name || ''}
        currentFileName={currentFile?.name}
        onCompile={handleCompile}
        isCompiling={isCompiling}
        onOpenSettings={() => setShowSettings(true)}
        onToggleRightPanel={() => setRightPanelOpen(!rightPanelOpen)}
        rightPanelOpen={rightPanelOpen}
      />

      <div className="flex-1 flex overflow-hidden">
        {/* Left Sidebar */}
        {sidebarOpen && (
          <EditorSidebar
            projectName={currentProject?.name || ''}
            files={files}
            currentFileId={currentFile?.id}
            onFileSelect={(file) => {
              setCurrentFile(file);
              setContent(file.content || '');
            }}
          />
        )}

        {/* Main Editor Area */}
        <div className="flex-1 flex">
          {/* Code Editor */}
          <div className="flex-1 flex flex-col border-r border-gray-800">
            {/* File Tab */}
            {currentFile && (
              <div className="h-10 border-b border-gray-800 flex items-center px-2">
                <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 rounded text-sm">
                  <span className="text-gray-300">{currentFile.name}</span>
                </div>
              </div>
            )}
            {/* Editor */}
            <div className="flex-1 overflow-hidden">
              <LatexEditor
                value={content}
                onChange={setContent}
                className="h-full"
              />
            </div>
          </div>

          {/* PDF Preview */}
          <div className="flex-1 flex flex-col">
            <PdfPreview
              pdfUrl={pdfUrl || undefined}
              isCompiling={isCompiling}
              error={compileError || undefined}
            />
          </div>
        </div>

        {/* Right Panel */}
        {rightPanelOpen && (
          <RightPanel
            activeTab={rightPanelTab}
            onTabChange={setRightPanelTab}
            logs={logs}
            onClose={() => setRightPanelOpen(false)}
          />
        )}
      </div>

      {/* AI Chat Panel */}
      <AIChatPanel projectId={projectId} context={content} />

      {/* Settings Modal */}
      {showSettings && (
        <SettingsModal onClose={() => setShowSettings(false)} />
      )}
    </div>
  );
}
