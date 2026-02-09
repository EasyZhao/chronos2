
import React from 'react';
import { JournalEntry } from '../types';
import { getCategoryStyles } from '../utils/colors';

interface MonthlyViewProps {
  date: Date;
  entries: JournalEntry[];
  onDayClick: (date: Date) => void;
}

const MonthlyView: React.FC<MonthlyViewProps> = ({ date, entries, onDayClick }) => {
  const firstDay = new Date(date.getFullYear(), date.getMonth(), 1);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  
  const startingDayOfWeek = firstDay.getDay();
  const daysInMonth = lastDay.getDate();

  const prevMonthLastDay = new Date(date.getFullYear(), date.getMonth(), 0).getDate();
  const calendarDays = [];

  // Previous month padding
  for (let i = startingDayOfWeek - 1; i >= 0; i--) {
    calendarDays.push({ day: prevMonthLastDay - i, monthType: 'prev' });
  }

  // Current month
  for (let i = 1; i <= daysInMonth; i++) {
    calendarDays.push({ day: i, monthType: 'current' });
  }

  // Next month padding
  const totalDays = 42; // 6 rows of 7 days
  const nextMonthPadding = totalDays - calendarDays.length;
  for (let i = 1; i <= nextMonthPadding; i++) {
    calendarDays.push({ day: i, monthType: 'next' });
  }

  const getDayEntries = (d: number, monthType: string) => {
    let checkDate: Date;
    if (monthType === 'prev') checkDate = new Date(date.getFullYear(), date.getMonth() - 1, d);
    else if (monthType === 'next') checkDate = new Date(date.getFullYear(), date.getMonth() + 1, d);
    else checkDate = new Date(date.getFullYear(), date.getMonth(), d);
    
    const ds = checkDate.toISOString().split('T')[0];
    return entries
      .filter(e => e.date === ds)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  };

  const handleCellClick = (d: number, monthType: string) => {
    let targetDate: Date;
    if (monthType === 'prev') targetDate = new Date(date.getFullYear(), date.getMonth() - 1, d);
    else if (monthType === 'next') targetDate = new Date(date.getFullYear(), date.getMonth() + 1, d);
    else targetDate = new Date(date.getFullYear(), date.getMonth(), d);
    onDayClick(targetDate);
  };

  return (
    <div className="flex flex-col h-full bg-slate-50/50">
      <div className="grid grid-cols-7 border-b border-slate-100 bg-white">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className="p-3 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest">
            {d}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 flex-1">
        {calendarDays.map((item, idx) => {
          const dayEntries = getDayEntries(item.day, item.monthType);
          const count = dayEntries.length;
          const isToday = item.monthType === 'current' && 
            item.day === new Date().getDate() && 
            date.getMonth() === new Date().getMonth() && 
            date.getFullYear() === new Date().getFullYear();

          return (
            <div 
              key={idx} 
              onClick={() => handleCellClick(item.day, item.monthType)}
              className={`border-r border-b border-slate-100 last:border-r-0 p-2 min-h-[120px] transition-all relative cursor-pointer group hover:bg-white flex flex-col ${
                item.monthType === 'current' ? 'bg-white/40' : 'bg-slate-50/30 text-slate-300'
              }`}
            >
              <div className="flex justify-between items-center mb-1">
                <span className={`inline-block w-7 h-7 leading-7 text-center rounded-lg text-xs font-bold transition-all ${
                  isToday ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-700'
                } ${item.monthType !== 'current' && 'text-slate-300'}`}>
                  {item.day}
                </span>
              </div>
              
              <div className="flex-1 space-y-1 overflow-hidden">
                {dayEntries.slice(0, 5).map((entry, eIdx) => (
                  <div 
                    key={eIdx}
                    className={`text-[9px] leading-tight px-1.5 py-0.5 rounded border border-transparent truncate category-tag ${getCategoryStyles(entry.category)}`}
                    title={`${entry.startTime} - ${entry.activity}`}
                  >
                    <span className="font-bold mr-1">{entry.startTime}</span>
                    {entry.activity}
                  </div>
                ))}
                {count > 5 && (
                  <div className="text-[9px] font-bold text-slate-400 pl-1">
                    + {count - 5} more
                  </div>
                )}
              </div>

              {count > 0 && (
                <div className="h-1 w-full bg-slate-100 rounded-full overflow-hidden mt-1 opacity-20 no-print">
                  <div className="h-full bg-indigo-500" style={{ width: '100%' }}></div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MonthlyView;
