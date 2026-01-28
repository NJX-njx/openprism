'use client';

import { useState } from 'react';
import {
  ChevronRight,
  ChevronDown,
  File,
  Folder,
  FolderOpen,
  Plus,
  MoreHorizontal,
  FileText,
  Image,
  FileCode,
} from 'lucide-react';
import { cn } from '@/lib/utils';

export interface FileNode {
  id: string;
  name: string;
  type: 'file' | 'folder';
  children?: FileNode[];
  path: string;
}

interface FileTreeProps {
  files: FileNode[];
  activeFile?: string;
  onFileSelect?: (file: FileNode) => void;
  onCreateFile?: (parentPath: string) => void;
  onCreateFolder?: (parentPath: string) => void;
  onRename?: (file: FileNode) => void;
  onDelete?: (file: FileNode) => void;
}

export function FileTree({
  files,
  activeFile,
  onFileSelect,
  onCreateFile,
  onCreateFolder,
}: FileTreeProps) {
  return (
    <div className="py-2">
      <div className="flex items-center justify-between px-3 py-1 mb-1">
        <span className="text-xs font-medium text-muted-foreground uppercase">Files</span>
        <button
          onClick={() => onCreateFile?.('/')}
          className="p-1 hover:bg-muted rounded"
          title="New file"
        >
          <Plus className="w-4 h-4" />
        </button>
      </div>
      {files.map((node) => (
        <FileTreeNode
          key={node.id}
          node={node}
          activeFile={activeFile}
          onFileSelect={onFileSelect}
          depth={0}
        />
      ))}
    </div>
  );
}

interface FileTreeNodeProps {
  node: FileNode;
  activeFile?: string;
  onFileSelect?: (file: FileNode) => void;
  depth: number;
}

function FileTreeNode({ node, activeFile, onFileSelect, depth }: FileTreeNodeProps) {
  const [isOpen, setIsOpen] = useState(depth < 2);
  const isActive = activeFile === node.path;

  const getFileIcon = (name: string) => {
    const ext = name.split('.').pop()?.toLowerCase();
    switch (ext) {
      case 'tex':
        return <FileCode className="w-4 h-4 text-green-600" />;
      case 'bib':
        return <FileText className="w-4 h-4 text-yellow-600" />;
      case 'png':
      case 'jpg':
      case 'jpeg':
      case 'pdf':
        return <Image className="w-4 h-4 text-purple-600" />;
      default:
        return <File className="w-4 h-4" />;
    }
  };

  if (node.type === 'folder') {
    return (
      <div>
        <div
          className={cn(
            'flex items-center gap-1 px-2 py-1 cursor-pointer hover:bg-muted rounded-sm mx-1',
            isActive && 'bg-primary/10'
          )}
          style={{ paddingLeft: `${depth * 12 + 8}px` }}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? (
            <ChevronDown className="w-4 h-4 text-muted-foreground" />
          ) : (
            <ChevronRight className="w-4 h-4 text-muted-foreground" />
          )}
          {isOpen ? (
            <FolderOpen className="w-4 h-4 text-blue-500" />
          ) : (
            <Folder className="w-4 h-4 text-blue-500" />
          )}
          <span className="text-sm truncate">{node.name}</span>
        </div>
        {isOpen && node.children && (
          <div>
            {node.children.map((child) => (
              <FileTreeNode
                key={child.id}
                node={child}
                activeFile={activeFile}
                onFileSelect={onFileSelect}
                depth={depth + 1}
              />
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      className={cn(
        'flex items-center gap-2 px-2 py-1 cursor-pointer hover:bg-muted rounded-sm mx-1',
        isActive && 'bg-primary/10 text-primary'
      )}
      style={{ paddingLeft: `${depth * 12 + 24}px` }}
      onClick={() => onFileSelect?.(node)}
    >
      {getFileIcon(node.name)}
      <span className="text-sm truncate">{node.name}</span>
    </div>
  );
}
