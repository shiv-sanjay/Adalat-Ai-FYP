import { useState, useEffect } from 'react';
import { 
  MessageSquare, 
  Trash2, 
  Clock, 
  ChevronRight,
  MessageCircle
} from 'lucide-react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  doc, 
  deleteDoc, 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

interface ChatSession {
  id: string;
  title: string;
  createdAt: any;
  updatedAt: any;
}

interface ChatHistoryProps {
  currentSessionId: string | null;
  onSelectSession: (id: string | null) => void;
}

export default function ChatHistory({ currentSessionId, onSelectSession }: ChatHistoryProps) {
  const { user } = useAuth();
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;

    const chatPath = `users/${user.uid}/chats`;
    const q = query(collection(db, chatPath), orderBy('updatedAt', 'desc'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const chatSessions = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as ChatSession[];
      setSessions(chatSessions);
      setLoading(false);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, chatPath);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (!user) return;

    if (deletingId !== id) {
      setDeletingId(id);
      // Auto-cancel after 3 seconds if not confirmed
      setTimeout(() => setDeletingId(prev => prev === id ? null : prev), 3000);
      return;
    }

    const docPath = `users/${user.uid}/chats/${id}`;
    const docRef = doc(db, docPath);
    try {
      await deleteDoc(docRef);
      setDeletingId(null);
      if (currentSessionId === id) {
        onSelectSession(null);
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, docPath);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col gap-2 p-2">
        {[1, 2, 3].map(i => (
          <div key={i} className="h-10 bg-white/5 rounded-lg animate-pulse" />
        ))}
      </div>
    );
  }

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between px-2 mb-3">
        <h3 className="text-[10px] uppercase tracking-widest text-slate-500 font-bold flex items-center gap-2">
          <Clock className="w-3 h-3" /> Recent Consultations
        </h3>
        <button 
          onClick={() => onSelectSession(null)}
          className="text-[9px] text-brand-emerald hover:text-emerald-400 font-bold uppercase tracking-tighter transition-colors"
        >
          + New Chat
        </button>
      </div>

      <div className="space-y-1 max-h-[300px] overflow-y-auto custom-scrollbar pr-1">
        {sessions.length === 0 ? (
          <div className="px-3 py-6 text-center border border-dashed border-white/5 rounded-xl">
            <MessageCircle className="w-5 h-5 text-slate-700 mx-auto mb-2 opacity-20" />
            <p className="text-[10px] text-slate-600 font-medium">No prior research found</p>
          </div>
        ) : (
          <AnimatePresence mode="popLayout">
            {sessions.map((session) => (
              <motion.div
                layout
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                key={session.id}
                className="group relative"
              >
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectSession(session.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectSession(session.id);
                    }
                  }}
                  className={cn(
                    "w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all duration-200 border cursor-pointer focus:outline-none focus:ring-1 focus:ring-brand-emerald/50",
                    currentSessionId === session.id 
                      ? "bg-brand-emerald/10 border-brand-emerald/20 text-brand-emerald" 
                      : "bg-transparent border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  )}
                >
                  <MessageSquare className={cn(
                    "w-3.5 h-3.5 transition-colors",
                    currentSessionId === session.id ? "text-brand-emerald" : "text-slate-600 group-hover:text-slate-400"
                  )} />
                  <div className="flex-1 overflow-hidden">
                    <p className="text-xs font-medium truncate leading-tight">{session.title || 'Legal Query'}</p>
                    <p className="text-[9px] opacity-40 tabular-nums">
                      {session.updatedAt?.toDate?.() ? new Date(session.updatedAt.toDate()).toLocaleDateString() : 'Active'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button 
                      onClick={(e) => handleDelete(e, session.id)}
                      onKeyDown={(e) => e.stopPropagation()}
                      className={cn(
                        "p-1 rounded transition-all flex items-center gap-1",
                        deletingId === session.id 
                          ? "bg-red-500/20 text-red-400 font-bold px-2 ring-1 ring-red-500/50" 
                          : "hover:bg-white/10 text-slate-500 hover:text-red-400"
                      )}
                    >
                      {deletingId === session.id ? (
                        <>
                          <Trash2 className="w-2.5 h-2.5" />
                          <span className="text-[9px] uppercase tracking-tighter">Confirm?</span>
                        </>
                      ) : (
                        <Trash2 className="w-2.5 h-2.5" />
                      )}
                    </button>
                    <ChevronRight className="w-3 h-3 opacity-20" />
                  </div>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        )}
      </div>
    </div>
  );
}
