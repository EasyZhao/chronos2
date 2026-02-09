
import React, { useState, useEffect } from 'react';
import { X, Save, Clock, Tag, FileText, Calendar as CalendarIcon, Hash } from 'lucide-react';
import { JournalEntry } from '../types';

interface EntryFormProps {
  onClose: () => void;
  onSubmit: (entries: JournalEntry[]) => void;
  defaultDate: string;
  initialEntry?: JournalEntry;
  availableCategories?: string[];
}

const EntryForm: React.FC<EntryFormProps> = ({ onClose, onSubmit, defaultDate, initialEntry, availableCategories = [] }) => {
  const [formData, setFormData] = useState({
    activity: '',
    date: defaultDate,
    startTime: '09:00',
    endTime: '10:00',
    category: 'Other',
    description: ''
  });

  useEffect(() => {
    if (initialEntry) {
      setFormData({
        activity: initialEntry.activity,
        date: initialEntry.date,
        startTime: initialEntry.startTime,
        endTime: initialEntry.endTime,
        category: initialEntry.category,
        description: initialEntry.description
      });
    } else {
      setFormData(prev => ({ ...prev, date: defaultDate }));
    }
  }, [initialEntry, defaultDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const entryData: JournalEntry = {
      ...formData,
      id: initialEntry ? initialEntry.id : Math.random().toString(36).substr(2, 9)
    };
    onSubmit([entryData]);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        <div className="px-6 py-4 border-b flex items-center justify-between bg-gradient-to-r from-slate-50 to-white">
          <h2 className="text-xl font-bold text-slate-800">
            {initialEntry ? 'Edit Activity' : 'New Activity'}
          </h2>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wider">
              <FileText size={14} /> Activity Name
            </label>
            <input
              required
              autoFocus
              type="text"
              placeholder="e.g., Morning Run, Team Meeting"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-300"
              value={formData.activity}
              onChange={e => setFormData(prev => ({ ...prev, activity: e.target.value }))}
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wider">
              <CalendarIcon size={14} /> Date
            </label>
            <input
              required
              type="date"
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
              value={formData.date}
              onChange={e => setFormData(prev => ({ ...prev, date: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wider">
                <Clock size={14} /> Start Time
              </label>
              <input
                required
                type="time"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                value={formData.startTime}
                onChange={e => setFormData(prev => ({ ...prev, startTime: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wider">
                <Clock size={14} /> End Time
              </label>
              <input
                required
                type="time"
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all"
                value={formData.endTime}
                onChange={e => setFormData(prev => ({ ...prev, endTime: e.target.value }))}
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase flex items-center gap-2 tracking-wider">
              <Hash size={14} /> Category / Tag
            </label>
            <div className="relative">
              <input
                required
                type="text"
                list="category-options"
                placeholder="Type or select a category..."
                className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder:text-slate-300"
                value={formData.category}
                onChange={e => setFormData(prev => ({ ...prev, category: e.target.value }))}
              />
              <datalist id="category-options">
                {availableCategories.map(cat => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 uppercase tracking-wider">
              Description
            </label>
            <textarea
              rows={3}
              placeholder="Any extra details..."
              className="w-full px-4 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all resize-none placeholder:text-slate-300"
              value={formData.description}
              onChange={e => setFormData(prev => ({ ...prev, description: e.target.value }))}
            />
          </div>

          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white py-4 rounded-xl font-bold shadow-lg shadow-indigo-100 flex items-center justify-center gap-2 transition-all active:scale-[0.98] mt-4"
          >
            <Save size={20} />
            {initialEntry ? 'Update Activity' : 'Save Activity'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default EntryForm;
