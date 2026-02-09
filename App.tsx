
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { 
  Plus, Calendar, List, PieChart, Mic, BookOpen, ChevronLeft, 
  ChevronRight, Check, X, Search, Printer, Share2, BarChart3, 
  Menu, Loader2, RefreshCw, Smartphone, Laptop
} from 'lucide-react';
import { JournalEntry, DashboardView } from './types';
import DailyView from './components/DailyView';
import WeeklyView from './components/WeeklyView';
import MonthlyView from './components/MonthlyView';
import VoiceModal from './components/VoiceModal';
import EntryForm from './components/EntryForm';
import SearchResultsView from './components/SearchResultsView';
import StatsView from './components/StatsView';
import SyncCenter from './components/SyncCenter';

const App: React.FC = () => {
  const [entries, setEntries] = useState<JournalEntry[]>([]);
  const [view, setView] = useState<DashboardView>('daily');
  const [currentDate, setCurrentDate] = useState(new Date());
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [isEntryFormOpen, setIsEntryFormOpen] = useState(false);
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<JournalEntry | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [isExporting, setIsExporting] = useState(false);
  
  // Persistent categories
  const [categories, setCategories] = useState<string[]>(['Work', 'Personal', 'Health', 'Leisure', 'Other']);

  // Load entries and categories from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('journal_entries');
    if (saved) setEntries(JSON.parse(saved));
    
    const savedCats = localStorage.getItem('journal_categories');
    if (savedCats) setCategories(JSON.parse(savedCats));
  }, []);

  // Save entries to localStorage
  useEffect(() => {
    localStorage.setItem('journal_entries', JSON.stringify(entries));
  }, [entries]);

  // Save categories to localStorage
  useEffect(() => {
    localStorage.setItem('journal_categories', JSON.stringify(categories));
  }, [categories]);

  const addEntries = (newEntries: JournalEntry[]) => {
    setEntries(prev => [...prev, ...newEntries]);
    newEntries.forEach(e => {
      if (!categories.some(cat => cat.toLowerCase() === e.category.toLowerCase())) {
        setCategories(prev => [...prev, e.category]);
      }
    });
  };

  const updateEntry = (updatedEntry: JournalEntry) => {
    setEntries(prev => prev.map(e => e.id === updatedEntry.id ? updatedEntry : e));
    if (!categories.some(cat => cat.toLowerCase() === updatedEntry.category.toLowerCase())) {
      setCategories(prev => [...prev, updatedEntry.category]);
    }
    setEditingEntry(null);
  };

  const removeEntry = (id: string) => {
    setEntries(prev => prev.filter(e => e.id !== id));
  };

  const changeDate = (offset: number) => {
    const next = new Date(currentDate);
    if (view === 'daily' || view === 'stats') next.setDate(next.getDate() + offset);
    else if (view === 'weekly') next.setDate(next.getDate() + offset * 7);
    else if (view === 'monthly') next.setMonth(next.getMonth() + offset);
    setCurrentDate(next);
  };

  const handleDayClick = (date: Date) => {
    setCurrentDate(date);
    setView('daily');
    setSearchQuery('');
  };

  const handleEditEntry = (entry: JournalEntry) => {
    setEditingEntry(entry);
    setIsEntryFormOpen(true);
  };

  const handleCloseEntryForm = () => {
    setIsEntryFormOpen(false);
    setEditingEntry(null);
  };

  const handleExport = () => {
    setIsExporting(true);
    setTimeout(() => {
      window.print();
      setIsExporting(false);
    }, 500);
  };

  const handleImport = (newEntries: JournalEntry[], mode: 'merge' | 'overwrite') => {
    if (mode === 'overwrite') {
      setEntries(newEntries);
    } else {
      // Merge unique entries by ID or activity/date/time combination
      setEntries(prev => {
        const combined = [...prev];
        newEntries.forEach(newE => {
          if (!combined.some(oldE => oldE.id === newE.id)) {
            combined.push(newE);
          }
        });
        return combined;
      });
    }
  };

  const filteredEntries = useMemo(() => {
    if (!searchQuery.trim()) return [];
    const q = searchQuery.toLowerCase();
    return entries.filter(e => 
      e.activity.toLowerCase().includes(q) || 
      e.description.toLowerCase().includes(q) ||
      e.category.toLowerCase().includes(q)
    ).sort((a, b) => b.date.localeCompare(a.date));
  }, [entries, searchQuery]);

  const getRefDateString = () => {
    const d = new Date(currentDate);
    return d.toISOString().split('T')[0];
  };

  const viewOptions: {id: DashboardView, label: string, icon: any}[] = [
    { id: 'daily', label: 'Daily', icon: Calendar },
    { id: 'weekly', label: 'Weekly', icon: List },
    { id: 'monthly', label: 'Monthly', icon: PieChart },
    { id: 'stats', label: 'Stats', icon: BarChart3 }
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 overflow-hidden">
      {/* Header */}
      <header className="bg-white border-b border-slate-200 px-4 md:px-6 py-4 flex items-center justify-between sticky top-0 z-10 gap-4 no-print">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-10 h-10 bg-indigo-600 rounded-xl flex items-center justify-center text-white shadow-lg">
            <BookOpen size={24} />
          </div>
          <h1 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 to-purple-600 hidden lg:block">
            Chronos
          </h1>
        </div>

        {/* Search Bar */}
        <div className="flex-1 max-w-md relative group">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Search size={18} className="text-slate-400 group-focus-within:text-indigo-500 transition-colors" />
          </div>
          <input
            type="text"
            placeholder="Search..."
            className="w-full pl-10 pr-10 py-2 bg-slate-100 border-transparent border focus:bg-white focus:border-indigo-200 focus:ring-4 focus:ring-indigo-50 rounded-xl text-sm transition-all focus:outline-none"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600"
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button 
            onClick={() => setIsSyncOpen(true)}
            className="flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 w-10 h-10 rounded-lg transition-all shadow-sm active:scale-95"
            title="Sync across devices"
          >
            <RefreshCw size={18} />
          </button>

          <button 
            disabled={isExporting}
            onClick={handleExport}
            className="hidden sm:flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 w-10 h-10 rounded-lg transition-all shadow-sm active:scale-95 disabled:opacity-50"
            title="Export to PDF"
          >
            {isExporting ? <Loader2 size={18} className="animate-spin" /> : <Printer size={18} />}
          </button>

          <button 
            onClick={() => setIsVoiceModalOpen(true)}
            className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium transition-all shadow-md active:scale-95"
          >
            <Mic size={18} />
            <span className="hidden sm:inline">Voice</span>
          </button>
          
          <button 
            onClick={() => {
              setEditingEntry(null);
              setIsEntryFormOpen(true);
            }}
            className="flex items-center justify-center bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 w-10 h-10 rounded-lg transition-all shadow-sm active:scale-95"
          >
            <Plus size={20} />
          </button>
        </div>
      </header>

      {/* View Switcher */}
      <nav className="bg-white border-b border-slate-200 px-4 py-2 flex items-center justify-center gap-2 no-print overflow-x-auto">
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl">
          {viewOptions.map((opt) => (
            <button
              key={opt.id}
              onClick={() => {
                setView(opt.id);
                setSearchQuery('');
              }}
              className={`px-3 md:px-5 py-2 rounded-lg text-sm font-bold transition-all flex items-center gap-2 whitespace-nowrap ${
                view === opt.id && !searchQuery
                  ? 'bg-white text-indigo-600 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-800 hover:bg-white/50'
              }`}
            >
              <opt.icon size={16} />
              <span>{opt.label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-1 overflow-auto p-4 md:p-8">
        <div className="max-w-6xl mx-auto flex flex-col gap-6">
          {!searchQuery && (
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <h2 className="text-xl md:text-2xl font-black text-slate-800">
                {view === 'daily' && currentDate.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
                {view === 'weekly' && `Week of ${currentDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                {view === 'monthly' && currentDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                {view === 'stats' && `Activity Insights`}
              </h2>
              <div className="flex items-center gap-2 no-print self-end sm:self-auto">
                <button onClick={() => changeDate(-1)} className="p-2 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm border border-slate-200">
                  <ChevronLeft size={20} />
                </button>
                <button 
                  onClick={() => setCurrentDate(new Date())}
                  className="text-xs font-bold uppercase tracking-wider text-indigo-600 hover:text-indigo-700 px-4 py-2 bg-indigo-50 rounded-lg"
                >
                  Today
                </button>
                <button onClick={() => changeDate(1)} className="p-2 hover:bg-slate-200 rounded-full transition-colors bg-white shadow-sm border border-slate-200">
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>
          )}

          {searchQuery && (
            <div className="flex items-center justify-between no-print">
              <h2 className="text-2xl font-bold">Search Results</h2>
              <p className="text-slate-500 font-medium">{filteredEntries.length} found</p>
            </div>
          )}

          <div className="bg-white rounded-[2rem] shadow-xl border border-slate-200 overflow-hidden min-h-[600px] flex flex-col">
            {searchQuery ? (
              <SearchResultsView results={filteredEntries} onEdit={handleEditEntry} onRemove={removeEntry} onGoToDate={handleDayClick} />
            ) : (
              <div className="flex-1 flex flex-col overflow-hidden">
                {view === 'daily' && <DailyView date={currentDate} entries={entries} onRemove={removeEntry} onEdit={handleEditEntry} />}
                {view === 'weekly' && <WeeklyView date={currentDate} entries={entries} onDayClick={handleDayClick} />}
                {view === 'monthly' && <MonthlyView date={currentDate} entries={entries} onDayClick={handleDayClick} />}
                {view === 'stats' && <StatsView date={currentDate} entries={entries} />}
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Modals */}
      {isSyncOpen && <SyncCenter onClose={() => setIsSyncOpen(false)} entries={entries} onImport={handleImport} />}
      {isVoiceModalOpen && <VoiceModal onClose={() => setIsVoiceModalOpen(false)} onFinish={addEntries} date={currentDate} />}
      {isEntryFormOpen && (
        <EntryForm 
          onClose={handleCloseEntryForm} 
          onSubmit={editingEntry ? (newEntries) => updateEntry(newEntries[0]) : addEntries}
          defaultDate={getRefDateString()}
          initialEntry={editingEntry || undefined}
          availableCategories={categories}
        />
      )}
    </div>
  );
};

export default App;
