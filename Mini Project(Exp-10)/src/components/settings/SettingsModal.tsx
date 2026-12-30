import React, { useState } from 'react';
import { 
  Settings, 
  Key, 
  Database, 
  Sparkles, 
  Check, 
  X, 
  ShieldCheck, 
  Volume2, 
  VolumeX, 
  Sun, 
  Moon,
  ExternalLink,
  Flame,
  LogOut,
  Layers
} from 'lucide-react';
import { useStudyMate } from '../../context/StudyMateContext';
import { AppSettings } from '../../types';
import { vectorStoreRegistry, VectorStoreProviderType } from '../../services/vectorStore';

export const SettingsModal: React.FC = () => {
  const { 
    isSettingsModalOpen, 
    setIsSettingsModalOpen, 
    settings, 
    updateSettings, 
    clearAllData,
    logout,
    currentUser
  } = useStudyMate();

  const [apiKey, setApiKey] = useState(settings.geminiApiKey);
  const [model, setModel] = useState(settings.model);
  const [useOfflineDemoMode, setUseOfflineDemoMode] = useState(settings.useOfflineDemoMode);
  const [soundEnabled, setSoundEnabled] = useState(settings.soundEnabled);
  const [theme, setTheme] = useState<'dark' | 'light'>(settings.theme);
  const [vectorProvider, setVectorProvider] = useState<VectorStoreProviderType>(vectorStoreRegistry.getActive().providerName);

  if (!isSettingsModalOpen) return null;

  const handleSave = () => {
    updateSettings({
      geminiApiKey: apiKey.trim(),
      model,
      useOfflineDemoMode,
      soundEnabled,
      theme
    });

    if (apiKey.trim()) {
      localStorage.setItem('studymate_gemini_key', apiKey.trim());
    } else {
      localStorage.removeItem('studymate_gemini_key');
    }

    vectorStoreRegistry.setProvider(vectorProvider);

    setIsSettingsModalOpen(false);
  };

  const handleResetData = () => {
    if (window.confirm('Are you sure you want to reset all data and reload pre-seeded lecture notes?')) {
      clearAllData();
      setIsSettingsModalOpen(false);
      window.location.reload();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm transition-colors duration-200">
      <div className="relative w-full max-w-lg rounded-3xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-8 space-y-6 shadow-2xl">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-950/80 text-indigo-800 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800">
              <Settings className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900 dark:text-white">Settings & Intelligence Engine</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">Gemini 2.5 Flash API Key & App Preferences</p>
            </div>
          </div>

          <button
            onClick={() => setIsSettingsModalOpen(false)}
            className="text-slate-400 dark:text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 font-bold"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Gemini API Key */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Key className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
              <span>Google Gemini API Key</span>
            </label>
            <a
              href="https://aistudio.google.com/app/apikey"
              target="_blank"
              rel="noreferrer"
              className="text-[11px] font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 flex items-center gap-0.5"
            >
              <span>Get Free Key</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>

          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="AIzaSy... (Leave blank to use pre-seeded local simulation)"
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:border-indigo-500 font-semibold"
          />
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Keys are saved strictly in your browser's client-side LocalStorage.
          </p>
        </div>

        {/* AI Model Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-purple-600 dark:text-purple-400" />
            <span>AI Model</span>
          </label>
          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (Recommended · Fastest & Most Accurate)</option>
            <option value="gemini-2.0-flash">Gemini 2.0 Flash (Fast & Multimodal)</option>
            <option value="gemini-1.5-flash">Gemini 1.5 Flash (Standard)</option>
            <option value="gemini-2.5-pro">Gemini 2.5 Pro (Deep Multimodal Reasoning)</option>
          </select>
        </div>

        {/* Vector Database Provider */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Vector Database Provider (RAG Layer)</span>
            </label>
            <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
              IVectorStore Pluggable
            </span>
          </div>
          <select
            value={vectorProvider}
            onChange={(e) => setVectorProvider(e.target.value as VectorStoreProviderType)}
            className="w-full rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 p-3 text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="browser">Browser Vector Store (Client-Side In-Memory + LocalStorage)</option>
            <option value="pgvector">PostgreSQL + pgvector (Scalable Relational + Cosine Index)</option>
            <option value="qdrant">Qdrant Vector Engine (Distributed HNSW & Payload Filtering)</option>
            <option value="pinecone">Pinecone Serverless (Cloud-Native Vector DB)</option>
            <option value="weaviate">Weaviate Cloud (GraphQL Vector Search)</option>
          </select>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            Easily swap vector engines without modifying retrieval or application logic. Remote stores automatically fallback locally when offline.
          </p>
        </div>

        {/* Preferences */}
        <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-900 dark:text-white block">Theme Mode</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Switch between Clean Light and Dark</span>
            </div>
            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-xl border border-slate-200 dark:border-slate-700">
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  theme === 'light' ? 'bg-white dark:bg-slate-700 text-indigo-700 dark:text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Sun className="h-3.5 w-3.5" />
                <span>Light</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`p-1.5 rounded-lg text-xs font-bold flex items-center gap-1 ${
                  theme === 'dark' ? 'bg-slate-900 text-white shadow-sm' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <span className="text-xs font-bold text-slate-900 dark:text-white block">Offline Simulation Fallback</span>
              <span className="text-[11px] text-slate-500 dark:text-slate-400 font-medium">Fallback to synthetic responses when offline</span>
            </div>
            <input
              type="checkbox"
              checked={useOfflineDemoMode}
              onChange={(e) => setUseOfflineDemoMode(e.target.checked)}
              className="h-4 w-4 rounded accent-indigo-600"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleResetData}
              className="text-[11px] font-bold text-rose-600 dark:text-rose-400 hover:text-rose-700"
            >
              Reset Data
            </button>
            {currentUser && (
              <button
                type="button"
                onClick={() => {
                  setIsSettingsModalOpen(false);
                  logout();
                }}
                className="flex items-center gap-1 text-[11px] font-bold text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400"
              >
                <LogOut className="h-3 w-3" />
                <span>Log Out</span>
              </button>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setIsSettingsModalOpen(false)}
              className="px-4 py-2 rounded-xl text-xs font-bold text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white shadow-md shadow-indigo-600/20"
            >
              Save Settings
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
