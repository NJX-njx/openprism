'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useUIStore } from '@/lib/store';
import { X } from 'lucide-react';

interface SettingsModalProps {
  onClose: () => void;
}

type SettingsTab = 'editor' | 'pdf' | 'files' | 'integrations';

export function SettingsModal({ onClose }: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<SettingsTab>('editor');
  const { theme, setTheme } = useUIStore();

  const [settings, setSettings] = useState({
    lightMode: false,
    autoFormat: false,
    liveCompile: false,
    vimMode: false,
    wordWrap: true,
    stickyScroll: true,
  });

  const tabs: { id: SettingsTab; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'pdf', label: 'PDF Viewer' },
    { id: 'files', label: 'File Management' },
    { id: 'integrations', label: 'Integrations' },
  ];

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-2xl max-h-[80vh] flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-48 border-r border-gray-800 py-4">
          <div className="px-4 mb-4">
            <h2 className="text-lg font-semibold text-white">Settings</h2>
          </div>
          <nav className="space-y-1 px-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                  activeTab === tab.id
                    ? 'bg-gray-800 text-white'
                    : 'text-gray-400 hover:text-white hover:bg-gray-800/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-800">
            <h3 className="text-lg font-medium text-white">
              {tabs.find((t) => t.id === activeTab)?.label}
            </h3>
            <button
              onClick={onClose}
              className="p-1 text-gray-400 hover:text-white rounded"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            {activeTab === 'editor' && (
              <div className="space-y-6">
                <SettingToggle
                  label="Light Mode"
                  description="Switch the interface to a light color scheme."
                  checked={settings.lightMode}
                  onChange={(v) => setSettings({ ...settings, lightMode: v })}
                />
                <SettingToggle
                  label="Auto Format"
                  description="Automatically add correct spacing before code commands"
                  checked={settings.autoFormat}
                  onChange={(v) => setSettings({ ...settings, autoFormat: v })}
                />
                <SettingToggle
                  label="Live Compile"
                  description="Automatically compile document while typing"
                  checked={settings.liveCompile}
                  onChange={(v) => setSettings({ ...settings, liveCompile: v })}
                />
                <SettingToggle
                  label="Vim Mode"
                  description="Enable Vim mode in the editor"
                  checked={settings.vimMode}
                  onChange={(v) => setSettings({ ...settings, vimMode: v })}
                />
                <SettingToggle
                  label="Disable Word Wrap"
                  description="Prevent automatic line wrapping, long lines require horizontal scrolling."
                  checked={!settings.wordWrap}
                  onChange={(v) => setSettings({ ...settings, wordWrap: !v })}
                />
                <SettingToggle
                  label="Disable Sticky Scroll"
                  description="Keep parent structures (sections, environments) visible while scrolling. Disable to prevent headers from sticking to the top."
                  checked={!settings.stickyScroll}
                  onChange={(v) => setSettings({ ...settings, stickyScroll: !v })}
                />
              </div>
            )}

            {activeTab === 'pdf' && (
              <div className="space-y-6">
                <SettingToggle
                  label="Double Page View"
                  description="Display PDF in two-page side-by-side view"
                  checked={false}
                  onChange={() => {}}
                />
                <SettingToggle
                  label="Sync Scroll"
                  description="Synchronize scrolling between editor and PDF preview"
                  checked={true}
                  onChange={() => {}}
                />
              </div>
            )}

            {activeTab === 'files' && (
              <div className="space-y-6">
                <SettingToggle
                  label="Show Hidden Files"
                  description="Show files starting with a dot in the file tree"
                  checked={false}
                  onChange={() => {}}
                />
              </div>
            )}

            {activeTab === 'integrations' && (
              <div className="space-y-6">
                <div className="p-4 bg-gray-800 rounded-lg">
                  <h4 className="text-white font-medium mb-2">Zotero</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Connect your Zotero account to sync citations and references
                  </p>
                  <Button variant="outline" size="sm">
                    Connect Zotero
                  </Button>
                </div>
                <div className="p-4 bg-gray-800 rounded-lg">
                  <h4 className="text-white font-medium mb-2">GitHub</h4>
                  <p className="text-gray-400 text-sm mb-4">
                    Connect GitHub to sync projects to repositories
                  </p>
                  <Button variant="outline" size="sm">
                    Connect GitHub
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

interface SettingToggleProps {
  label: string;
  description: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SettingToggle({ label, description, checked, onChange }: SettingToggleProps) {
  return (
    <div className="flex items-center justify-between">
      <div>
        <h4 className="text-white font-medium">{label}</h4>
        <p className="text-gray-400 text-sm">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative w-11 h-6 rounded-full transition-colors ${
          checked ? 'bg-primary' : 'bg-gray-700'
        }`}
      >
        <span
          className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
            checked ? 'translate-x-6' : 'translate-x-1'
          }`}
        />
      </button>
    </div>
  );
}
