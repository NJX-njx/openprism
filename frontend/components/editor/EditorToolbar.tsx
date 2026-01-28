'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/lib/store';
import {
  ChevronDown,
  Settings,
  Share2,
  Play,
  RefreshCw,
  PanelRight,
  Menu,
  FileText,
  Download,
  MoreHorizontal,
} from 'lucide-react';

interface EditorToolbarProps {
  projectName: string;
  currentFileName?: string;
  onCompile: () => void;
  isCompiling: boolean;
  onOpenSettings: () => void;
  onToggleRightPanel: () => void;
  rightPanelOpen: boolean;
}

export function EditorToolbar({
  projectName,
  currentFileName,
  onCompile,
  isCompiling,
  onOpenSettings,
  onToggleRightPanel,
  rightPanelOpen,
}: EditorToolbarProps) {
  const { toggleSidebar } = useUIStore();
  const [showShareMenu, setShowShareMenu] = useState(false);

  return (
    <header className="h-12 border-b border-gray-800 flex items-center justify-between px-3 bg-gray-950">
      {/* Left Section */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleSidebar}
          className="text-gray-400 hover:text-white"
        >
          <Menu className="w-5 h-5" />
        </Button>

        <Link href="/dashboard" className="flex items-center gap-2 hover:opacity-80">
          <div className="w-6 h-6 bg-primary rounded flex items-center justify-center">
            <span className="text-white font-bold text-xs">P</span>
          </div>
        </Link>

        <div className="flex items-center gap-1 ml-2">
          <span className="text-white font-medium">{projectName}</span>
          <ChevronDown className="w-4 h-4 text-gray-500" />
        </div>

        <Button
          variant="ghost"
          size="sm"
          className="text-gray-400 hover:text-white ml-2"
          onClick={() => setShowShareMenu(!showShareMenu)}
        >
          Share
        </Button>
      </div>

      {/* Center Section - Current File */}
      {currentFileName && (
        <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-2">
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-800 rounded-lg">
            <FileText className="w-4 h-4 text-gray-400" />
            <span className="text-sm text-gray-300">{currentFileName}</span>
          </div>
        </div>
      )}

      {/* Right Section */}
      <div className="flex items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="text-gray-400 hover:text-white"
        >
          Tools
        </Button>

        <Button
          variant="default"
          size="sm"
          onClick={onCompile}
          disabled={isCompiling}
          className="gap-2"
        >
          {isCompiling ? (
            <>
              <RefreshCw className="w-4 h-4 animate-spin" />
              Compiling
            </>
          ) : (
            <>
              <Play className="w-4 h-4" />
              Compile
            </>
          )}
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onToggleRightPanel}
          className={rightPanelOpen ? 'text-primary' : 'text-gray-400 hover:text-white'}
        >
          <PanelRight className="w-5 h-5" />
        </Button>

        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenSettings}
          className="text-gray-400 hover:text-white"
        >
          <Settings className="w-5 h-5" />
        </Button>
      </div>
    </header>
  );
}
