import { useState } from 'react';
import { Search, Gavel, Scale, Loader2, ExternalLink, Sparkles, BookOpen } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { chatWithGraph } from '../../lib/langgraph';
import { cn } from '../../lib/utils';

export default function CaseLawLookup() {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<string | null>(null);
  const [isSearching, setIsSearching] = useState(false);

  const handleSearch = async () => {
    if (!query.trim()) return;

    setIsSearching(true);
    const prompt = `Act as a Case Law Research Assistant for Pakistan. 
    Find relevant case law precedents, statutes, or Supreme Court/High Court rulings related to: "${query}".
    Provide a structured response including:
    1. Relevant Statutes/Acts (e.g. PPC Section 302).
    2. Famous Case Law Reference (Citation if possible, like 2024 SCMR 1234).
    3. Core legal principles involved.
    4. Current legal standing.
    Search only for information within the jurisdiction of Pakistan.`;

    const result = await chatWithGraph([{ role: 'user', content: prompt }]);
    setResults(result);
    setIsSearching(false);
  };

  return (
    <div className="max-w-4xl mx-auto p-8 space-y-10 animate-in fade-in duration-500">
      <div className="text-center space-y-4 pt-4">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/5 text-[10px] font-bold text-emerald-400 uppercase tracking-[0.2em] border border-white/10 shadow-lg backdrop-blur-md">
          <Gavel className="w-3.5 h-3.5" /> Pakistan Jurisprudence
        </div>
        <h2 className="text-4xl font-serif font-bold text-white tracking-tight">Case Law & Statues Search</h2>
        <p className="text-sm text-slate-500 max-w-lg mx-auto leading-relaxed">
          The ultimate engine for searching Pakistan's judicial database for precedents, section mappings, and rulings.
        </p>
      </div>

      <div className="relative group">
        <div className="absolute inset-y-0 left-0 pl-6 flex items-center pointer-events-none">
          <Search className="w-6 h-6 text-slate-500 group-focus-within:text-brand-emerald transition-colors" />
        </div>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
          placeholder="Topic or Citation (e.g. 'Murder 302 punishment', '2023 SCMR 451')"
          className="w-full bg-white/5 border border-white/10 rounded-3xl pl-16 pr-40 py-6 text-white placeholder:text-slate-600 focus:outline-none focus:ring-4 focus:ring-brand-emerald/10 focus:border-brand-emerald transition-all shadow-2xl text-lg backdrop-blur-xl"
        />
        <button
          onClick={handleSearch}
          disabled={!query.trim() || isSearching}
          className="absolute right-3 top-1/2 -translate-y-1/2 bg-brand-emerald text-brand-dark px-8 py-3.5 rounded-2xl font-bold text-sm hover:bg-emerald-400 disabled:opacity-30 transition-all flex items-center gap-2 shadow-xl shadow-emerald-500/10 active:scale-[0.98]"
        >
          {isSearching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Sparkles className="w-5 h-5" />}
          <span>Search Repository</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
         {[
           { label: 'Supreme Court', count: 'Recent Rulings', icon: Scale, color: 'text-emerald-400' },
           { label: 'Statutes', count: 'PPC, CrPC, CPC', icon: Gavel, color: 'text-blue-400' },
           { label: 'Library', count: 'SCMR, PLD, CLC', icon: BookOpen, color: 'text-orange-400' },
         ].map((stat, i) => (
           <div key={i} className="bg-white/5 p-5 rounded-2xl border border-white/10 flex items-center gap-4 hover:bg-white/10 transition-colors cursor-default">
             <div className="p-3 bg-white/5 rounded-xl">
               <stat.icon className={cn("w-5 h-5", stat.color)} />
             </div>
             <div>
               <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{stat.label}</p>
               <p className="text-xs font-bold text-white mt-0.5">{stat.count}</p>
             </div>
           </div>
         ))}
      </div>

      <AnimatePresence>
        {results && (
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            className="frosted-glass rounded-3xl overflow-hidden shadow-2xl"
          >
             <div className="p-5 border-b border-white/5 bg-white/5 backdrop-blur-md flex items-center justify-between px-8">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Judicial Search Records</span>
                <button className="flex items-center gap-2 text-[10px] font-bold text-slate-400 hover:text-white transition-colors uppercase tracking-widest">
                   <ExternalLink className="w-3.5 h-3.5" /> Source References
                </button>
             </div>
             <div className="p-10 markdown-body">
                <ReactMarkdown>{results}</ReactMarkdown>
             </div>
          </motion.div>
        )}
      </AnimatePresence>

      {isSearching && (
        <div className="py-24 flex flex-col items-center justify-center space-y-8 text-center">
            <div className="relative">
              <div className="w-24 h-24 border-4 border-white/5 rounded-full border-t-brand-emerald animate-spin"></div>
              <Scale className="w-8 h-8 text-white absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
            </div>
            <div className="space-y-3">
              <p className="font-serif italic text-white text-xl tracking-wide">"Insaaf ka Tarazu"</p>
              <p className="text-[10px] text-slate-500 uppercase tracking-[0.4em] font-bold animate-pulse">Scanning Federal Judicial Records...</p>
            </div>
        </div>
      )}
    </div>
  );
}
