
import React from 'react';
import { JournalEntry } from '../types';
import { Clock, Trash2, Edit2 } from 'lucide-react';
import { getCategoryStyles } from '../utils/colors';

interface DailyViewProps {
  date: Date;
  entries: JournalEntry[];
  onRemove: (id: string) => void;
  onEdit: (entry: JournalEntry) => void;
}

const DailyView: React.FC<DailyViewProps> = ({ date, entries, onRemove, onEdit }) => {
  const dateStr = date.toISOString().split('T')[0];
  const dailyEntries = entries
    .filter(e => e.date === dateStr)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const hours = Array.from({ length: 24 }, (_, i) => i);

  return (
    <div className="flex h-full">
      {/* Timeline Sidebar */}
      <div className="timeline-sidebar w-20 border-r border-slate-100 bg-slate-50/50 p-4 space-y-8 text-right flex flex-col">
        {hours.map(h => (
          <div key={h} className="text-xs font-semibold text-slate-400 h-12 flex items-center justify-end">
            {h.toString().padStart(2, '0')}:00
          </div>
        ))}
      </div>

      {/* Activities Content */}
      <div className="flex-1 p-6 overflow-auto custom-scrollbar">
        {dailyEntries.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-4">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center">
              <Clock size={32} />
            </div>
            <p>No activities logged for this day yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {dailyEntries.map(entry => (
              <div 
                key={entry.id}
                className="group relative bg-white border border-slate-200 rounded-xl p-4 shadow-sm hover:shadow-md transition-all border-l-4 border-l-slate-200 hover:border-l-indigo-500"
              >
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wider uppercase ${getCategoryStyles(entry.category)}`}>
                        {entry.category}
                      </span>
                      <span className="text-sm font-semibold text-indigo-600">
                        {entry.startTime} - {entry.endTime}
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-800">{entry.activity}</h3>
                    {entry.description && (
                      <p className="text-slate-500 text-sm leading-relaxed">{entry.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity no-print">
                    <button 
                      onClick={() => onEdit(entry)}
                      className="text-slate-400 hover:text-indigo-600 p-2 hover:bg-indigo-50 rounded-lg transition-all"
                      title="Edit activity"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => onRemove(entry.id)}
                      className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-all"
                      title="Delete activity"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyView;
