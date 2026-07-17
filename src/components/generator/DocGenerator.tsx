import { useState } from 'react';
import { FileText, Wand2, Download, Printer, Copy, Loader2, Info, ChevronRight, Check } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { motion, AnimatePresence } from 'motion/react';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { chatWithGraph } from '../../lib/langgraph';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { cn } from '../../lib/utils';

const TEMPLATES = [
  { id: 'rent', label: 'Rent Agreement', description: 'Standard residential/commercial rent deed' },
  { id: 'affidavit', label: 'General Affidavit', description: 'Universal legal statement for various uses' },
  { id: 'power', label: 'Power of Attorney', description: 'Authorize someone to act on your behalf' },
  { id: 'notice', label: 'Legal Notice', description: 'Formal notice for recovery or breach of contract' },
  { id: 'sale', label: 'Sale Deed (Draft)', description: 'Draft for property or vehicle sale' },
];

export default function DocGenerator() {
  const { user } = useAuth();
  const [selectedTemplate, setSelectedTemplate] = useState(TEMPLATES[0]);
  const [details, setDetails] = useState('');
  const [draft, setDraft] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleGenerate = async () => {
    if (!details.trim() || !user) return;

    setIsGenerating(true);
    const prompt = `Generate a formal legal draft for a ${selectedTemplate.label} based on Pakistani law.
    Use standard court wording and structure.
    Include placeholders like [FULL NAME], [CNIC NUMBER], [ADDRESS] where necessary.
    The specific details for this document are: ${details}`;

    try {
      const result = await chatWithGraph([{ role: 'user', content: prompt }]);
      setDraft(result);

      // Save to Firestore
      const formsPath = `users/${user.uid}/forms`;
      await addDoc(collection(db, formsPath), {
        templateId: selectedTemplate.id,
        details: details,
        content: result,
        createdAt: serverTimestamp()
      });
    } catch (error) {
      console.error("Draft Generation Error:", error);
      if (user) {
        handleFirestoreError(error, OperationType.CREATE, `users/${user.uid}/forms`);
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleCopy = () => {
    if (!draft) return;
    navigator.clipboard.writeText(draft);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Template Selection */}
        <div className="lg:col-span-4 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-serif font-bold text-white tracking-tight">Legal Form Generator</h2>
            <p className="text-xs text-slate-500 capitalize tracking-wide font-medium">Select a standardized document template</p>
          </div>

          <div className="frosted-glass rounded-3xl overflow-hidden shadow-2xl">
            <div className="p-2 space-y-1">
              {TEMPLATES.map((t) => (
                <button
                  key={t.id}
                  onClick={() => {
                    setSelectedTemplate(t);
                    setDraft(null);
                  }}
                  className={cn(
                    "w-full text-left p-4 rounded-2xl transition-all flex items-center justify-between group",
                    selectedTemplate.id === t.id 
                      ? 'bg-brand-emerald text-brand-dark shadow-lg shadow-emerald-500/10' 
                      : 'text-slate-400 hover:bg-white/5 hover:text-white'
                  )}
                >
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide">{t.label}</p>
                    <p className={cn(
                      "text-[10px] mt-1 italic",
                      selectedTemplate.id === t.id ? 'text-brand-dark/70' : 'text-slate-500 group-hover:text-slate-400'
                    )}>
                      {t.description}
                    </p>
                  </div>
                  {selectedTemplate.id === t.id && <ChevronRight className="w-4 h-4" />}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 flex gap-3">
             <Info className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
             <div className="space-y-1">
               <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest leading-none">Drafting Disclaimer</p>
               <p className="text-[10px] text-slate-400 leading-normal italic">
                 Drafts must be printed on Stamp Paper of appropriate value and notarized by a gazetted officer or oath commissioner.
               </p>
             </div>
          </div>
        </div>

        {/* Input & Output */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          <div className="frosted-glass rounded-3xl p-6 shadow-2xl space-y-6">
            <div className="space-y-4">
               <div>
                  <h3 className="text-xs font-bold text-white uppercase tracking-widest mb-1 leading-none">Transaction Details</h3>
                  <p className="text-[10px] text-slate-500 mb-4 tracking-wide font-medium capitalize">Input specific names, addresses, and conditions here</p>
               </div>
               <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={`Example: Rental flat in Gulshan-e-Iqbal Karachi, owner is Ahmed, tenant is Bilal, monthly rent 40,000 PKR, 11 months term...`}
                className="w-full bg-white/5 border border-white/10 rounded-2xl px-5 py-4 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-brand-emerald focus:ring-4 focus:ring-brand-emerald/10 transition-all resize-none min-h-[140px] custom-scrollbar"
              />
            </div>
            
            <button
              onClick={handleGenerate}
              disabled={!details.trim() || isGenerating}
              className="w-full bg-brand-emerald text-brand-dark font-bold py-4 rounded-2xl disabled:opacity-30 hover:bg-emerald-400 transition-all flex items-center justify-center gap-3 shadow-xl shadow-emerald-500/10 active:scale-[0.98]"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  <span>Drafting Legal Text...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-5 h-5" />
                  <span>Generate Formal Draft</span>
                </>
              )}
            </button>
          </div>

          <AnimatePresence>
            {draft && (
              <motion.div 
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="frosted-glass rounded-3xl overflow-hidden shadow-2xl"
              >
                <div className="p-4 border-b border-white/5 flex items-center justify-between bg-white/5 backdrop-blur-md px-6">
                    <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Document Preview</span>
                    <div className="flex gap-2">
                      <button 
                        onClick={handleCopy}
                        className={cn(
                          "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-all text-xs font-bold uppercase tracking-tighter",
                          copied ? "bg-emerald-500 text-brand-dark" : "bg-white/5 text-slate-400 hover:text-white"
                        )}
                      >
                        {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copied ? "Copied" : "Copy"}
                      </button>
                      <button className="p-2 bg-white/5 hover:bg-white/10 rounded-lg transition-colors text-slate-400 hover:text-white">
                        <Printer className="w-4 h-4" />
                      </button>
                    </div>
                </div>
                <div className="p-10 markdown-body font-normal bg-neutral-900/40 min-h-[500px]">
                    <ReactMarkdown>{draft}</ReactMarkdown>
                </div>
                <div className="p-4 bg-emerald-500/5 border-t border-white/5 text-center">
                   <p className="text-[10px] font-bold text-emerald-400 uppercase tracking-[0.3em]">Official Court Draft Format Optimized</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
