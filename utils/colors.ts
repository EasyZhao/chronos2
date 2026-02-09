
export const getCategoryStyles = (category: string) => {
  const cat = category.toLowerCase();
  
  // Predefined defaults
  if (cat === 'work') return 'bg-blue-100 text-blue-700 border-blue-200';
  if (cat === 'personal') return 'bg-purple-100 text-purple-700 border-purple-200';
  if (cat === 'health') return 'bg-emerald-100 text-emerald-700 border-emerald-200';
  if (cat === 'leisure') return 'bg-amber-100 text-amber-700 border-amber-200';
  
  // Hash function for custom categories
  let hash = 0;
  for (let i = 0; i < cat.length; i++) {
    hash = cat.charCodeAt(i) + ((hash << 5) - hash);
  }
  
  const colors = [
    { bg: 'bg-rose-100', text: 'text-rose-700', border: 'border-rose-200' },
    { bg: 'bg-cyan-100', text: 'text-cyan-700', border: 'border-cyan-200' },
    { bg: 'bg-orange-100', text: 'text-orange-700', border: 'border-orange-200' },
    { bg: 'bg-pink-100', text: 'text-pink-700', border: 'border-pink-200' },
    { bg: 'bg-indigo-100', text: 'text-indigo-700', border: 'border-indigo-200' },
    { bg: 'bg-lime-100', text: 'text-lime-700', border: 'border-lime-200' },
  ];
  
  const index = Math.abs(hash) % colors.length;
  const c = colors[index];
  return `${c.bg} ${c.text} ${c.border}`;
};
