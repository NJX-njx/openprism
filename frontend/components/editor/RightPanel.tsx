'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  X,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  Info,
  MessageSquare,
  FileText,
} from 'lucide-react';

interface LogItem {
  type: 'error' | 'warning';
  message: string;
  file?: string;
}

interface RightPanelProps {
  activeTab: 'info' | 'comments' | 'logs';
  onTabChange: (tab: 'info' | 'comments' | 'logs') => void;
  logs: LogItem[];
  onClose: () => void;
}

export function RightPanel({ activeTab, onTabChange, logs, onClose }: RightPanelProps) {
  return (
    <div className="w-80 border-l border-gray-800 bg-gray-950 flex flex-col">
      {/* Header */}
      <div className="h-10 border-b border-gray-800 flex items-center justify-between px-3">
        <div className="flex">
          <button
            onClick={() => onTabChange('info')}
            className={`px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'info'
                ? 'text-white border-b-2 border-primary'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Info
          </button>
          <button
            onClick={() => onTabChange('comments')}
            className={`px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'comments'
                ? 'text-white border-b-2 border-primary'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Comments
          </button>
          <button
            onClick={() => onTabChange('logs')}
            className={`px-3 py-2 text-sm font-medium transition-colors ${
              activeTab === 'logs'
                ? 'text-white border-b-2 border-primary'
                : 'text-gray-400 hover:text-gray-300'
            }`}
          >
            Logs
          </button>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-gray-400 hover:text-white rounded"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        {activeTab === 'info' && <ProjectInfoTab />}
        {activeTab === 'comments' && <CommentsTab />}
        {activeTab === 'logs' && <LogsTab logs={logs} />}
      </div>
    </div>
  );
}

function ProjectInfoTab() {
  return (
    <div className="p-4 space-y-4">
      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-2">Project Stats</h3>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Word Count</span>
            <span className="text-white">1,234</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Files</span>
            <span className="text-white">3</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Last Edited</span>
            <span className="text-white">Just now</span>
          </div>
        </div>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-400 mb-2">Collaborators</h3>
        <div className="flex -space-x-2">
          <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center text-white text-sm">
            You
          </div>
        </div>
        <button className="mt-2 text-sm text-primary hover:underline">
          + Invite collaborators
        </button>
      </div>
    </div>
  );
}

function CommentsTab() {
  return (
    <div className="p-4">
      <div className="text-center py-8">
        <MessageSquare className="w-10 h-10 text-gray-600 mx-auto mb-3" />
        <p className="text-gray-400 text-sm">No comments yet</p>
        <p className="text-gray-500 text-xs mt-1">
          Select text and click "Add Comment"
        </p>
      </div>
    </div>
  );
}

function LogsTab({ logs }: { logs: LogItem[] }) {
  if (logs.length === 0) {
    return (
      <div className="p-4">
        <div className="text-center py-8">
          <FileText className="w-10 h-10 text-gray-600 mx-auto mb-3" />
          <p className="text-gray-400 text-sm">No logs yet</p>
          <p className="text-gray-500 text-xs mt-1">
            Warnings and errors will appear after compilation
          </p>
        </div>
      </div>
    );
  }

  const errors = logs.filter((l) => l.type === 'error');
  const warnings = logs.filter((l) => l.type === 'warning');

  return (
    <div className="p-4">
      <div className="flex items-center gap-2 mb-4">
        <h3 className="text-white font-medium">Warnings & Errors</h3>
        <span className="text-xs px-2 py-0.5 bg-gray-800 rounded text-gray-400">
          {logs.length}
        </span>
      </div>

      <div className="space-y-3">
        {errors.map((log, i) => (
          <div
            key={`error-${i}`}
            className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-red-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-red-300 break-words">{log.message}</p>
                {log.file && (
                  <p className="text-xs text-red-400/70 mt-1">{log.file}</p>
                )}
              </div>
              <Button size="sm" variant="ghost" className="text-xs text-red-400 hover:text-red-300">
                Fix with AI
              </Button>
            </div>
          </div>
        ))}

        {warnings.map((log, i) => (
          <div
            key={`warning-${i}`}
            className="p-3 bg-yellow-500/10 border border-yellow-500/30 rounded-lg"
          >
            <div className="flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-yellow-400 mt-0.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm text-yellow-300 break-words">{log.message}</p>
                {log.file && (
                  <p className="text-xs text-yellow-400/70 mt-1">{log.file}</p>
                )}
              </div>
              <Button size="sm" variant="ghost" className="text-xs text-yellow-400 hover:text-yellow-300">
                Fix with AI
              </Button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
