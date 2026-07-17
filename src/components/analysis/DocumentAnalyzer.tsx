import { useState } from 'react';
import { Upload, FileText, Loader2, CheckCircle2, AlertCircle, Sparkles, Database } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { analyzeLegalDocument, analyzeLegalDocumentStream } from '../../lib/gemini';
import { cn } from '../../lib/utils';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';

export default function DocumentAnalyzer() {
  const { user } = useAuth();
  const [file, setFile] = useState<File | null>(null);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      if (selectedFile.size > 10 * 1024 * 1024) {
        setError("File size exceeds 10MB limit.");
        return;
      }
      setFile(selectedFile);
      setAnalysis(null);
      setError(null);
    }
  };

  const readFile = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const base64 = (reader.result as string).split(',')[1];
        resolve(base64);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  };

  const handleAnalyze = async () => {
    if (!file || !user) return;

    setIsAnalyzing(true);
    setAnalysis("");
    setError(null);

    try {
      const base64 = await readFile(file);
      const stream = analyzeLegalDocumentStream(base64, file.type);
      
      let fullAnalysis = "";
      for await (const chunk of stream) {
        fullAnalysis += chunk;
        setAnalysis(fullAnalysis);
      }

      // Save to Firestore
      const docPath = `users/${user.uid}/documents`;
      await addDoc(collection(db, docPath), {
        fileName: file.name,
        fileType: file.type,
        analysis: fullAnalysis,
        createdAt: serverTimestamp()
      });
    } catch (err) {
      setError("Failed to process file. Please try a different document.");
      console.error(err);
      if (user) {
        handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/documents`);
      }
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="p-8 space-y-8 animate-in fade-in duration-500">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
        {/* Upload Card */}
        <div className="lg:col-span-1 space-y-6">
          <div className="space-y-2">
            <h2 className="text-xl font-serif font-bold text-white">Document Analysis</h2>
            <p className="text-xs text-slate-500">Scan legal papers for risks and summaries.</p>
          </div>

          <div className={cn(
            "p-8 rounded-3xl border-2 border-dashed transition-all relative overflow-hidden group",
            file ? "border-brand-emerald bg-brand-emerald/5" : "border-white/10 hover:border-white/20 bg-white/5"
          )}>
            <label className="flex flex-col items-center justify-center cursor-pointer gap-4 relative z-10">
              <div className={cn(
                "w-14 h-14 rounded-2xl flex items-center justify-center transition-all",
                file ? "bg-brand-emerald text-brand-dark shadow-lg shadow-emerald-500/20" : "bg-white/5 text-slate-400 group-hover:bg-white/10"
              )}>
                {file ? <CheckCircle2 className="w-7 h-7" /> : <Upload className="w-7 h-7" />}
              </div>
              <div className="text-center">
                <p className="text-sm font-bold text-white">
                  {file ? file.name : "Choose Legal Document"}
                </p>
                <p className="text-[10px] text-slate-500 mt-2 uppercase tracking-widest font-bold">
                  PDF, DOCX, or Image (Max 10MB)
                </p>
              </div>
              <input type="file" className="hidden" onChange={handleFileChange} accept=".pdf,.docx,.doc,.jpg,.jpeg,.png" />
            </label>
          </div>

          <button
            onClick={handleAnalyze}
            disabled={!file || isAnalyzing}
            className="w-full bg-brand-emerald text-brand-dark font-bold py-4 rounded-2xl disabled:opacity-30 disabled:cursor-not-allowed hover:bg-emerald-400 transition-all flex items-center justify-center gap-2 shadow-xl shadow-emerald-500/10 active:scale-[0.98]"
          >
            {isAnalyzing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>Processing Legal Context...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Analyze Document</span>
              </>
            )}
          </button>

          {error && (
            <div className="flex items-center gap-3 p-4 bg-red-500/10 text-red-400 rounded-2xl text-[10px] uppercase font-bold tracking-widest border border-red-500/20">
              <AlertCircle className="w-4 h-4" />
              {error}
            </div>
          )}
        </div>

        {/* Analysis Result */}
        <div className="lg:col-span-2">
          <div className="frosted-glass rounded-3xl min-h-[500px] flex flex-col overflow-hidden">
            <div className="p-5 border-b border-white/5 flex items-center justify-between bg-white/5 backdrop-blur-md">
              <div className="flex items-center gap-3">
                <FileText className="w-5 h-5 text-emerald-400" />
                <h3 className="text-xs font-bold text-white uppercase tracking-widest">Analysis Report</h3>
              </div>
              <div className="flex items-center gap-2">
                 <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                 <span className="text-[10px] font-bold text-slate-500 uppercase tracking-tighter">AI Precision High</span>
              </div>
            </div>
            
            <div className="flex-1 p-8 overflow-y-auto custom-scrollbar">
              {!analysis && !isAnalyzing && (
                <div className="h-full flex flex-col items-center justify-center text-center text-slate-500 space-y-6 opacity-40">
                  <div className="p-6 bg-white/5 rounded-full">
                    <Database className="w-12 h-12" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-bold text-white">Awaiting Document Source</p>
                    <p className="text-xs">Upload a lease, contract, or affidavit for AI scanning</p>
                  </div>
                </div>
              )}

              {isAnalyzing && !analysis && (
                <div className="h-full flex flex-col items-center justify-center space-y-8">
                  <div className="relative">
                    <div className="w-20 h-20 border-4 border-white/5 rounded-full border-t-brand-emerald animate-spin"></div>
                    <Sparkles className="w-8 h-8 text-brand-emerald absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
                  </div>
                  <div className="text-center space-y-2">
                    <p className="font-bold text-white text-lg tracking-tight">Consulting Pakistan Jurisprudence</p>
                    <p className="text-[10px] text-slate-500 animate-pulse uppercase tracking-[0.2em] font-bold">Extracting key clauses & potential risks...</p>
                  </div>
                </div>
              )}

              {(analysis || (isAnalyzing && analysis)) && (
                <div className="markdown-body animate-in fade-in slide-in-from-bottom-4 duration-700">
                  <ReactMarkdown>{analysis}</ReactMarkdown>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
