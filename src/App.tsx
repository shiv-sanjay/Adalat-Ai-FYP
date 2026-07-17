/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState } from 'react';
import { 
  MessageSquare, 
  FileText, 
  Search, 
  Gavel, 
  Upload, 
  Settings, 
  Info,
  Scale,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Database
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import { useAuth } from './context/AuthContext';
import Login from './components/auth/Login';
import ChatInterface from './components/chat/ChatInterface';
import ChatHistory from './components/chat/ChatHistory';
import DocumentAnalyzer from './components/analysis/DocumentAnalyzer';
import DocGenerator from './components/generator/DocGenerator';
import CaseLawLookup from './components/lookup/CaseLawLookup';

type Feature = 'chat' | 'analyze' | 'generate' | 'lookup';

export default function App() {
  const { user, loading, logout } = useAuth();
  const [activeFeature, setActiveFeature] = useState<Feature>('chat');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);

  const handleSelectSession = (id: string | null) => {
    setCurrentSessionId(id);
    setActiveFeature('chat');
  };

  if (loading) {
    return (
      <div className="h-screen frosted-bg flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-white/10 border-t-brand-emerald rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!user) {
    return <Login />;
  }

  const features = [
    { id: 'chat', label: 'Legal Chatbot', icon: MessageSquare, description: 'Natural language assistance', color: 'text-emerald-400' },
    { id: 'analyze', label: 'Doc Analysis', icon: Upload, description: 'Summarize & scan texts', color: 'text-blue-400' },
    { id: 'generate', label: 'Form Generator', icon: FileText, description: 'Draft common legal deeds', color: 'text-orange-400' },
    { id: 'lookup', label: 'Case Law Lookup', icon: Search, description: 'Search judicial records', color: 'text-amber-400' },
  ];

  return (
    <div className="h-screen frosted-bg flex flex-col overflow-hidden font-sans select-none relative">
      {/* Background Mesh */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-900/30 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px] pointer-events-none"></div>

      {/* Top Navbar */}
      <nav className="h-16 flex items-center justify-between px-6 frosted-nav z-50">
        <div className="flex items-center gap-4">
          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="p-2 hover:bg-white/10 rounded-lg text-slate-400 transition-colors"
          >
            <Menu className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-brand-emerald rounded-lg flex items-center justify-center font-bold text-brand-dark shadow-lg shadow-brand-emerald/20">A</div>
            <span className="text-xl font-serif font-bold tracking-tight text-white uppercase">ADALAT <span className="text-brand-emerald font-light lowercase font-sans">ai</span></span>
            <div className="hidden sm:block ml-4 px-2 py-0.5 rounded border border-emerald-500/30 text-[9px] text-emerald-400 uppercase tracking-widest font-bold">Pakistani Legal Intelligence</div>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <div className="hidden md:flex bg-white/5 rounded-full p-1 border border-white/10">
            <button className="px-4 py-1 text-xs bg-white/10 rounded-full font-medium text-white">English</button>
            <button className="px-4 py-1 text-xs text-slate-400 hover:text-white transition-colors urdu-text" style={{lineHeight: 1}}>اردو</button>
          </div>
          <div className="flex items-center gap-3 pl-4 border-l border-white/10">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-bold text-white leading-none">{user.displayName}</p>
              <button 
                onClick={logout}
                className="text-[10px] text-slate-500 hover:text-red-400 transition-colors uppercase tracking-widest font-bold"
              >
                Sign Out
              </button>
            </div>
            <img 
              src={user.photoURL || `https://ui-avatars.com/api/?name=${user.displayName}`} 
              alt="Avatar" 
              className="w-10 h-10 rounded-full border border-white/20 bg-gradient-to-tr from-emerald-500 to-blue-500"
            />
          </div>
        </div>
      </nav>

      {/* Main UI */}
      <main className="flex-1 flex gap-4 p-4 overflow-hidden relative z-10">
        <AnimatePresence mode="popLayout">
          {isSidebarOpen && (
            <motion.aside
              initial={{ x: -280, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -280, opacity: 0 }}
              className="w-72 flex flex-col gap-4 shrink-0 h-full overflow-y-auto"
            >
              {/* Feature Tiles */}
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-3 space-y-1">
                <h3 className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3 px-2 mt-1">Navigation</h3>
                {features.map((feature) => (
                  <button
                    key={feature.id}
                    onClick={() => setActiveFeature(feature.id as Feature)}
                    className={cn(
                      "w-full flex items-center justify-between gap-4 px-4 py-3 rounded-xl transition-all duration-200 group text-left",
                      activeFeature === feature.id 
                        ? "bg-white/10 text-white border border-white/10 shadow-lg" 
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <feature.icon className={cn("w-4 h-4", feature.color)} />
                      <div className="flex flex-col">
                        <span className="font-bold text-xs">{feature.label}</span>
                      </div>
                    </div>
                    {activeFeature === feature.id && <ChevronRight className="w-3 h-3 text-emerald-400" />}
                  </button>
                ))}
              </div>

              {/* Chat History Section */}
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-3">
                <ChatHistory currentSessionId={currentSessionId} onSelectSession={handleSelectSession} />
              </div>

              {/* Compliance Info */}
              <div className="bg-white/5 backdrop-blur-xl rounded-2xl border border-white/10 p-4 mt-auto">
                <div className="flex items-center gap-2 mb-3">
                  <Scale className="w-4 h-4 text-emerald-400" />
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Legal Status</span>
                </div>
                <p className="text-[10px] text-slate-500 leading-relaxed italic">
                  Information provided is purely for guidance. Consult a qualified High Court Advocate for finalized legal actions.
                </p>
                <div className="mt-4 flex items-center gap-2 text-[10px] text-slate-600 border-t border-white/5 pt-3">
                  <Info className="w-3 h-3" />
                  v1.2.0-stable | Verified Laws
                </div>
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* Content Container */}
        <section className="flex-1 bg-white/5 backdrop-blur-xl rounded-3xl border border-white/10 flex flex-col shadow-2xl overflow-hidden min-w-0">
          <div className="flex-1 overflow-y-auto custom-scrollbar">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeFeature}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 1.02 }}
                transition={{ duration: 0.2 }}
                className="h-full"
              >
                {activeFeature === 'chat' && (
                  <ChatInterface 
                    sessionId={currentSessionId} 
                    onSessionChange={setCurrentSessionId} 
                  />
                )}
                {activeFeature === 'analyze' && <DocumentAnalyzer />}
                {activeFeature === 'generate' && <DocGenerator />}
                {activeFeature === 'lookup' && <CaseLawLookup />}
              </motion.div>
            </AnimatePresence>
          </div>
        </section>
      </main>

      {/* Global Footer */}
      <footer className="h-8 px-6 frosted-nav flex items-center justify-between text-[10px] text-slate-500 z-50">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span> 
            <Database className="w-3 h-3" /> Law Engine Online
          </span>
          <span className="flex items-center gap-1 border-l border-white/10 pl-4">
            <Settings className="w-3 h-3" /> Precision Mode active
          </span>
        </div>
        <div className="font-medium tracking-wide">DESIGNED FOR LEGAL EXCELLENCE IN PAKISTAN</div>
      </footer>
    </div>
  );
}

