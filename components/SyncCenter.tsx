
import React, { useState } from 'react';
import { X, Copy, Download, Upload, Check, AlertCircle, Smartphone, Laptop, RefreshCw, Save } from 'lucide-react';
import { JournalEntry } from '../types';

interface SyncCenterProps {
  onClose: () => void;
  entries: JournalEntry[];
  onImport: (newEntries: JournalEntry[], mode: 'merge' | 'overwrite') => void;
}

const SyncCenter: React.FC<SyncCenterProps> = ({ onClose, entries, onImport }) => {
  const [syncCode, setSyncCode] = useState('');
  const [importCode, setImportCode] = useState('');
  const [isCopied, setIsCopied] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const generateSyncCode = () => {
    try {
      const json = JSON.stringify(entries);
      const base64 = btoa(unescape(encodeURIComponent(json)));
      setSyncCode(base64);
    } catch (e) {
      setError('Failed to generate sync code.');
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(syncCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  const handleExportFile = () => {
    const json = JSON.stringify(entries, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chronos_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  const handleImportCode = (mode: 'merge' | 'overwrite') => {
    try {
      setError('');
      if (!importCode.trim()) return;
      const json = decodeURIComponent(escape(atob(importCode)));
      const parsed = JSON.parse(json);
      if (Array.isArray(parsed)) {
        onImport(parsed, mode);
        setSuccess(`Successfully ${mode}ed ${parsed.length} entries!`);
        setImportCode('');
        setTimeout(() => setSuccess(''), 3000);
      } else {
        throw new Error();
      }
    } catch (e) {
      setError('Invalid sync code. Please check and try again.');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>, mode: 'merge' | 'overwrite') => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (Array.isArray(parsed)) {
          onImport(parsed, mode);
          setSuccess(`Imported ${parsed.length} entries via file.`);
          setTimeout(() => setSuccess(''), 3000);
        }
      } catch (err) {
        setError('Invalid backup file.');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
      <div className="bg-white w-full max-w-2xl rounded-[2rem] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-8 py-6 border-b border-slate-100 flex items-center justify-between bg-gradient-to-br from-indigo-50/50 to-white">
          <div>
            <h2 className="text-xl font-bold text-slate-800 flex items-center gap-2">
              <RefreshCw size={20} className="text-indigo-600" />
              Sync Center
            </h2>
            <p className="text-xs text-slate-400 font-medium uppercase tracking-wider mt-1">Cross-device Data Portability</p>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full text-slate-400">
            <X size={20} />
          </button>
        </div>

        <div className="flex-1 overflow-auto p-8 space-y-8 custom-scrollbar">
          {/* Instructions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-2xl border border-slate-100">
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <Laptop size={20} className="text-slate-600" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-800">On Computer</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Generate a Sync Code or Backup File to save your progress.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0">
                <Smartphone size={20} className="text-slate-600" />
              </div>
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-slate-800">On Phone</h4>
                <p className="text-xs text-slate-500 leading-relaxed">Select "Add to Home Screen" in Chrome menu to install as an app.</p>
              </div>
            </div>
          </div>

          {/* Export Section */}
          <div className="space-y-4">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Export Data</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button 
                onClick={generateSyncCode}
                className="flex items-center justify-center gap-3 bg-white border-2 border-slate-100 hover:border-indigo-100 hover:bg-indigo-50/30 p-4 rounded-2xl transition-all"
              >
                <RefreshCw size={18} className="text-indigo-600" />
                <span className="text-sm font-bold text-slate-700">Generate Sync Code</span>
              </button>
              <button 
                onClick={handleExportFile}
                className="flex items-center justify-center gap-3 bg-white border-2 border-slate-100 hover:border-emerald-100 hover:bg-emerald-50/30 p-4 rounded-2xl transition-all"
              >
                <Download size={18} className="text-emerald-600" />
                <span className="text-sm font-bold text-slate-700">Download Backup</span>
              </button>
            </div>

            {syncCode && (
              <div className="bg-slate-900 rounded-xl p-4 relative group">
                <p className="text-[10px] text-slate-500 mb-2 font-mono break-all line-clamp-3">
                  {syncCode}
                </p>
                <button 
                  onClick={copyToClipboard}
                  className="w-full flex items-center justify-center gap-2 bg-indigo-600 text-white py-2 rounded-lg text-xs font-bold hover:bg-indigo-700 transition-colors"
                >
                  {isCopied ? <Check size={14} /> : <Copy size={14} />}
                  {isCopied ? 'Copied Code!' : 'Copy Entire Code'}
                </button>
              </div>
            )}
          </div>

          {/* Import Section */}
          <div className="space-y-4 pt-4 border-t border-slate-100">
            <h3 className="text-sm font-black text-slate-400 uppercase tracking-[0.2em]">Import Data</h3>
            
            <div className="space-y-3">
              <textarea 
                placeholder="Paste your sync code here..."
                value={importCode}
                onChange={(e) => setImportCode(e.target.value)}
                className="w-full h-24 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs font-mono focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all resize-none"
              />
              
              <div className="flex gap-3">
                <button 
                  disabled={!importCode}
                  onClick={() => handleImportCode('merge')}
                  className="flex-1 bg-slate-800 text-white py-3 rounded-xl text-sm font-bold hover:bg-slate-700 transition-colors disabled:opacity-30"
                >
                  Merge Data
                </button>
                <button 
                  disabled={!importCode}
                  onClick={() => handleImportCode('overwrite')}
                  className="flex-1 border-2 border-red-100 text-red-600 py-3 rounded-xl text-sm font-bold hover:bg-red-50 transition-colors disabled:opacity-30"
                >
                  Overwrite Current
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-between gap-4 p-4 bg-slate-50 rounded-xl">
              <span className="text-xs font-bold text-slate-500">Or upload a backup file:</span>
              <label className="cursor-pointer bg-white border border-slate-200 px-4 py-2 rounded-lg text-xs font-bold text-slate-700 hover:bg-slate-50 shadow-sm">
                <Upload size={14} className="inline mr-2" />
                Select File
                <input type="file" accept=".json" onChange={(e) => handleFileUpload(e, 'merge')} className="hidden" />
              </label>
            </div>
          </div>

          {error && (
            <div className="p-4 bg-red-50 text-red-600 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
              <AlertCircle size={16} />
              {error}
            </div>
          )}
          {success && (
            <div className="p-4 bg-emerald-50 text-emerald-600 rounded-xl text-xs font-bold flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
              <Check size={16} />
              {success}
            </div>
          )}
        </div>

        <div className="p-8 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button 
            onClick={onClose}
            className="px-8 py-3 bg-white border border-slate-200 rounded-xl font-bold text-slate-600 hover:bg-slate-100 transition-all shadow-sm"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};

export default SyncCenter;
