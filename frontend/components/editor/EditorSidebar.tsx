'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FileTree, FileNode } from './FileTree';
import { ProjectFile } from '@/lib/store';
import {
  FolderPlus,
  FilePlus,
  Search,
  MessageSquare,
  Settings,
  ChevronDown,
} from 'lucide-react';

interface EditorSidebarProps {
  projectName: string;
  files: ProjectFile[];
  currentFileId?: string;
  onFileSelect: (file: ProjectFile) => void;
}

export function EditorSidebar({
  projectName,
  files,
  currentFileId,
  onFileSelect,
}: EditorSidebarProps) {
  const [activeTab, setActiveTab] = useState<'files' | 'chats'>('files');
  const [searchQuery, setSearchQuery] = useState('');

  // Convert flat file list to tree structure
  const buildFileTree = (files: ProjectFile[]): FileNode[] => {
    return files.map((file) => ({
      id: file.id,
      name: file.name,
      path: file.path,
      type: 'file' as const,
    }));
  };

  const fileTree = buildFileTree(files);

  const filteredFiles = searchQuery
    ? files.filter((f) => f.name.toLowerCase().includes(searchQuery.toLowerCase()))
    : files;

  return (
    <div className="w-60 border-r border-gray-800 flex flex-col bg-gray-950">
      {/* Project Header */}
      <div className="p-3 border-b border-gray-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-white font-medium truncate">{projectName}</span>
            <ChevronDown className="w-4 h-4 text-gray-500" />
          </div>
          <Button variant="ghost" size="icon" className="h-7 w-7 text-gray-400">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-800">
        <button
          onClick={() => setActiveTab('files')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            activeTab === 'files'
              ? 'text-white border-b-2 border-primary'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Files
        </button>
        <button
          onClick={() => setActiveTab('chats')}
          className={`flex-1 py-2 text-sm font-medium transition-colors ${
            activeTab === 'chats'
              ? 'text-white border-b-2 border-primary'
              : 'text-gray-400 hover:text-gray-300'
          }`}
        >
          Chats
        </button>
        <div className="flex items-center px-2 gap-1">
          <button className="p-1 text-gray-400 hover:text-white rounded">
            <Search className="w-4 h-4" />
          </button>
          <button className="p-1 text-gray-400 hover:text-white rounded">
            <FilePlus className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Search */}
      {activeTab === 'files' && searchQuery && (
        <div className="p-2">
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-8 bg-gray-900 border-gray-700 text-sm"
          />
        </div>
      )}

      {/* File List */}
      {activeTab === 'files' && (
        <div className="flex-1 overflow-y-auto">
          <FileTree
            files={fileTree}
            activeFile={currentFileId}
            onFileSelect={(node) => {
              const file = files.find((f) => f.id === node.id);
              if (file) onFileSelect(file);
            }}
          />
        </div>
      )}

      {/* Chats Tab */}
      {activeTab === 'chats' && (
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="text-center">
            <MessageSquare className="w-8 h-8 text-gray-600 mx-auto mb-2" />
            <p className="text-gray-500 text-sm">No chat history</p>
          </div>
        </div>
      )}

      {/* Bottom Section - Quick Links */}
      <div className="p-2 border-t border-gray-800">
        <div className="space-y-1 text-xs">
          <button className="w-full text-left px-2 py-1 text-gray-500 hover:text-gray-300 rounded">
            *What is Prism?
          </button>
          <button className="w-full text-left px-2 py-1 text-gray-500 hover:text-gray-300 rounded">
            *Features
          </button>
          <button className="w-full text-left px-2 py-1 text-gray-500 hover:text-gray-300 rounded">
            *Collaboration
          </button>
          <button className="w-full text-left px-2 py-1 text-gray-500 hover:text-gray-300 rounded">
            *References
          </button>
        </div>
      </div>
    </div>
  );
}
