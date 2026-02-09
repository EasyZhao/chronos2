
import React from 'react';
import { JournalEntry } from '../types';
import { Clock, Trash2, Edit2, Calendar, ArrowRight } from 'lucide-react';
import { getCategoryStyles } from '../utils/colors';

interface SearchResultsViewProps {
  results: JournalEntry[];
  onRemove: (id: string) => void;
  onEdit: (entry: JournalEntry) => void;
  onGoToDate: (date: Date) => void;
}

const SearchResultsView: React.FC<SearchResultsViewProps> = ({ results, onRemove, onEdit, onGoToDate }) => {
  if (results.length === 0) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-12 text-slate-400 gap-4">
        <div className="w-20 h-20 rounded-full bg-slate-50 flex items-center justify-center border border-slate-100">
          <Clock size={40} className="text-slate-300" />
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-slate-600">No matching entries</p>
          <p className="text-sm max-w-xs mx-auto mt-1">Try searching for something else or check your spelling.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 overflow-auto custom-scrollbar h-full">
      <div className="space-y-4 max-w-4xl mx-auto">
        {results.map(entry => {
          const entryDate = new Date(entry.date);
          const formattedDate = entryDate.toLocaleDateString('en-US', { 
            weekday: 'short', 
            month: 'short', 
            day: 'numeric',
            year: 'numeric'
          });

          return (
            <div 
              key={entry.id}
              className="group relative bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md transition-all border-l-4 border-l-slate-200 hover:border-l-indigo-500"
            >
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border tracking-wider uppercase ${getCategoryStyles(entry.category)}`}>
                      {entry.category}
                    </span>
                    <span className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                      <Calendar size={14} className="text-indigo-400" />
                      {formattedDate}
                    </span>
                    <span className="text-sm font-medium text-slate-400 flex items-center gap-1.5">
                      <Clock size={14} className="text-slate-300" />
                      {entry.startTime} - {entry.endTime}
                    </span>
                  </div>
                  
                  <h3 className="text-lg font-bold text-slate-800 group-hover:text-indigo-600 transition-colors">
                    {entry.activity}
                  </h3>
                  
                  {entry.description && (
                    <p className="text-slate-500 text-sm leading-relaxed line-clamp-2 italic">
                      "{entry.description}"
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button 
                    onClick={() => onGoToDate(new Date(entry.date))}
                    className="flex items-center gap-2 text-xs font-bold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 px-4 py-2 rounded-xl transition-all"
                  >
                    VIEW DAY
                    <ArrowRight size={14} />
                  </button>
                  <div className="h-8 w-px bg-slate-100 hidden md:block"></div>
                  <button 
                    onClick={() => onEdit(entry)}
                    className="text-slate-400 hover:text-indigo-600 p-2 hover:bg-indigo-50 rounded-lg transition-all"
                    title="Edit entry"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button 
                    onClick={() => onRemove(entry.id)}
                    className="text-slate-400 hover:text-red-500 p-2 hover:bg-red-50 rounded-lg transition-all"
                    title="Delete entry"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default SearchResultsView;
