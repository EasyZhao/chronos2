
import React, { useMemo, useState } from 'react';
import { JournalEntry } from '../types';
import { getCategoryStyles } from '../utils/colors';
import { Clock, TrendingUp, Calendar, Filter } from 'lucide-react';

interface StatsViewProps {
  date: Date;
  entries: JournalEntry[];
}

const StatsView: React.FC<StatsViewProps> = ({ date, entries }) => {
  const [range, setRange] = useState<'day' | 'week' | 'month'>('week');

  const filteredEntries = useMemo(() => {
    const dStr = date.toISOString().split('T')[0];
    
    if (range === 'day') {
      return entries.filter(e => e.date === dStr);
    } else if (range === 'week') {
      const start = new Date(date);
      start.setDate(date.getDate() - date.getDay());
      const end = new Date(start);
      end.setDate(start.getDate() + 6);
      
      return entries.filter(e => {
        const entryDate = new Date(e.date);
        return entryDate >= start && entryDate <= end;
      });
    } else {
      const month = date.getMonth();
      const year = date.getFullYear();
      return entries.filter(e => {
        const entryDate = new Date(e.date);
        return entryDate.getMonth() === month && entryDate.getFullYear() === year;
      });
    }
  }, [entries, date, range]);

  const stats = useMemo(() => {
    const categoryMinutes: Record<string, number> = {};
    const activityMinutes: Record<string, number> = {};
    let totalMinutes = 0;

    filteredEntries.forEach(entry => {
      const [startH, startM] = entry.startTime.split(':').map(Number);
      const [endH, endM] = entry.endTime.split(':').map(Number);
      
      let duration = (endH * 60 + endM) - (startH * 60 + startM);
      if (duration < 0) duration += 24 * 60; // Handle overnight if any

      totalMinutes += duration;
      
      const cat = entry.category || 'Other';
      categoryMinutes[cat] = (categoryMinutes[cat] || 0) + duration;
      
      activityMinutes[entry.activity] = (activityMinutes[entry.activity] || 0) + duration;
    });

    return {
      categoryMinutes: Object.entries(categoryMinutes).sort((a, b) => b[1] - a[1]),
      activityMinutes: Object.entries(activityMinutes).sort((a, b) => b[1] - a[1]).slice(0, 5),
      totalMinutes
    };
  }, [filteredEntries]);

  const formatDuration = (mins: number) => {
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  };

  return (
    <div className="flex flex-col h-full bg-slate-50">
      {/* Range Toggle */}
      <div className="bg-white border-b border-slate-100 p-4 flex items-center justify-between no-print">
        <div className="flex items-center gap-2 text-slate-500 font-medium">
          <Filter size={16} />
          <span className="text-sm">Analysis Period:</span>
        </div>
        <div className="flex bg-slate-100 p-1 rounded-lg">
          {(['day', 'week', 'month'] as const).map(r => (
            <button
              key={r}
              onClick={() => setRange(r)}
              className={`px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-wider transition-all ${
                range === r ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
              }`}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 overflow-auto p-8 space-y-8 custom-scrollbar">
        {stats.totalMinutes === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
            <TrendingUp size={48} className="opacity-20" />
            <p className="text-lg">No data to analyze for this period.</p>
          </div>
        ) : (
          <div className="max-w-4xl mx-auto space-y-8">
            {/* Overview Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center mb-4">
                  <Clock size={24} />
                </div>
                <h4 className="text-slate-500 text-xs font-bold uppercase tracking-widest">Total Active Time</h4>
                <p className="text-3xl font-black text-slate-800 mt-1">{formatDuration(stats.totalMinutes)}</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-emerald-50 text-emerald-600 rounded-xl flex items-center justify-center mb-4">
                  <TrendingUp size={24} />
                </div>
                <h4 className="text-slate-500 text-xs font-bold uppercase tracking-widest">Activities Tracked</h4>
                <p className="text-3xl font-black text-slate-800 mt-1">{filteredEntries.length}</p>
              </div>
              <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col items-center text-center">
                <div className="w-12 h-12 bg-amber-50 text-amber-600 rounded-xl flex items-center justify-center mb-4">
                  <Calendar size={24} />
                </div>
                <h4 className="text-slate-500 text-xs font-bold uppercase tracking-widest">Unique Tags</h4>
                <p className="text-3xl font-black text-slate-800 mt-1">{stats.categoryMinutes.length}</p>
              </div>
            </div>

            {/* Visual Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Category Breakdown */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                  Time by Category
                </h3>
                <div className="space-y-6">
                  {stats.categoryMinutes.map(([cat, mins]) => {
                    const percent = Math.round((mins / stats.totalMinutes) * 100);
                    return (
                      <div key={cat} className="space-y-2">
                        <div className="flex justify-between items-center text-sm font-bold">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] uppercase tracking-wider ${getCategoryStyles(cat)}`}>
                            {cat}
                          </span>
                          <span className="text-slate-400">{formatDuration(mins)} ({percent}%)</span>
                        </div>
                        <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-indigo-500 transition-all duration-1000"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Top Activities */}
              <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-100">
                <h3 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                  Top Activities
                </h3>
                <div className="space-y-4">
                  {stats.activityMinutes.map(([act, mins], idx) => (
                    <div key={act} className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center font-bold text-slate-400 text-sm">
                        #{idx + 1}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-bold text-slate-700 truncate">{act}</h4>
                        <p className="text-xs text-slate-400">{formatDuration(mins)}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-black text-indigo-600">
                          {Math.round((mins / stats.totalMinutes) * 100)}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StatsView;
