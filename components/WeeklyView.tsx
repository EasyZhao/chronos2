
import React from 'react';
import { JournalEntry } from '../types';
import { getCategoryStyles } from '../utils/colors';
import { Clock, ExternalLink } from 'lucide-react';

interface WeeklyViewProps {
  date: Date;
  entries: JournalEntry[];
  onDayClick: (date: Date) => void;
}

const WeeklyView: React.FC<WeeklyViewProps> = ({ date, entries, onDayClick }) => {
  // Start from Sunday of current week
  const startOfWeek = new Date(date);
  startOfWeek.setDate(date.getDate() - date.getDay());

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(startOfWeek);
    d.setDate(startOfWeek.getDate() + i);
    return d;
  });

  const getDayEntries = (d: Date) => {
    const ds = d.toISOString().split('T')[0];
    return entries
      .filter(e => e.date === ds)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      <div className="grid grid-cols-7 border-b border-slate-100 bg-white">
        {days.map((day, idx) => {
          const isToday = day.toDateString() === new Date().toDateString();
          return (
            <div 
              key={idx} 
              className={`p-4 text-center border-r border-slate-100 last:border-0 ${isToday ? 'bg-indigo-50/30' : ''}`}
            >
              <span className="block text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">
                {day.toLocaleDateString('en-US', { weekday: 'short' })}
              </span>
              <span className={`inline-block mt-2 w-10 h-10 leading-10 rounded-2xl text-lg font-black transition-all ${
                isToday ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-800'
              }`}>
                {day.getDate()}
              </span>
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-7 flex-1 overflow-hidden">
        {days.map((day, idx) => {
          const dayEntries = getDayEntries(day);
          const isToday = day.toDateString() === new Date().toDateString();
          
          return (
            <div 
              key={idx} 
              onClick={() => onDayClick(day)}
              className={`border-r border-slate-100 last:border-0 flex flex-col min-h-0 cursor-pointer group transition-all hover:bg-white ${
                isToday ? 'bg-indigo-50/10' : ''
              }`}
            >
              <div className="flex-1 p-2 space-y-2 overflow-y-auto custom-scrollbar">
                {dayEntries.length === 0 ? (
                  <div className="h-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <span className="text-[10px] font-bold text-slate-300 uppercase">Empty</span>
                  </div>
                ) : (
                  dayEntries.map(entry => (
                    <div 
                      key={entry.id} 
                      className="bg-white border border-slate-100 rounded-xl p-2.5 shadow-sm hover:shadow-md hover:border-indigo-200 transition-all border-l-4"
                      style={{ borderLeftColor: 'rgb(79 70 229 / 0.3)' }}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`text-[8px] font-black px-1.5 py-0.5 rounded-full border uppercase tracking-wider truncate max-w-[40px] ${getCategoryStyles(entry.category)}`}>
                          {entry.category}
                        </span>
                        <span className="text-[8px] font-bold text-slate-400">
                          {entry.startTime}
                        </span>
                      </div>
                      <div className="font-bold text-slate-800 text-[11px] leading-tight truncate" title={entry.activity}>
                        {entry.activity}
                      </div>
                    </div>
                  ))
                )}
              </div>
              
              <div className="p-2 border-t border-transparent group-hover:border-slate-100 flex justify-center">
                <div className="p-1 rounded-lg bg-slate-100 text-slate-400 opacity-0 group-hover:opacity-100 transition-all">
                  <ExternalLink size={12} />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default WeeklyView;
