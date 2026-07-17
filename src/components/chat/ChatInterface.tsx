import { useState, useEffect, useRef } from 'react';
import { Send, Mic, MicOff, User, Bot, Loader2, Sparkles, Trash2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  onSnapshot, 
  serverTimestamp, 
  doc, 
  updateDoc,
  arrayUnion,
  getDoc,
  setDoc,
  limit
} from 'firebase/firestore';
import { cn } from '../../lib/utils';
import { chatWithAI, chatWithAIStream } from '../../lib/gemini';
import { useAuth } from '../../context/AuthContext';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';

interface Message {
  role: 'user' | 'model';
  content: string;
  createdAt?: any;
}

interface ChatInterfaceProps {
  sessionId: string | null;
  onSessionChange: (id: string | null) => void;
}

export default function ChatInterface({ sessionId, onSessionChange }: ChatInterfaceProps) {
  const { user } = useAuth();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Initialize or load chat session
  useEffect(() => {
    if (!user) return;

    const initChat = async () => {
      const chatPath = `users/${user.uid}/chats`;
      const q = query(collection(db, chatPath), orderBy('createdAt', 'desc'), limit(1));
      
      try {
        // Find existing session or let it be null (will create on first message)
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, chatPath);
      }
    };

    initChat();
  }, [user]);

  // Listen to messages if we have a sessionId
  useEffect(() => {
    if (!user || !sessionId) {
      setMessages([]);
      return;
    }

    const chatDocRef = doc(db, `users/${user.uid}/chats`, sessionId);
    const unsubscribe = onSnapshot(chatDocRef, (docSnap) => {
      // Don't overwrite state if we are currently loading/streaming
      if (docSnap.exists() && !isLoading) {
        const data = docSnap.data();
        setMessages(data.messages || []);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, chatDocRef.path);
    });

    return () => unsubscribe();
  }, [user, sessionId, isLoading]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSend = async (text: string = input) => {
    if (!text.trim() || isLoading || !user) return;

    setIsLoading(true);
    setInput('');

    try {
      let currentSessionId = sessionId;
      const chatPath = `users/${user.uid}/chats`;

      // Create session if it doesn't exist
      if (!currentSessionId) {
        const newSessionRef = doc(collection(db, chatPath));
        await setDoc(newSessionRef, {
          title: text.slice(0, 30) + (text.length > 30 ? '...' : ''),
          messages: [],
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        currentSessionId = newSessionRef.id;
        onSessionChange(currentSessionId);
      }

      const userPart = { role: 'user' as const, content: text, createdAt: new Date().toISOString() };
      const chatDocRef = doc(db, chatPath, currentSessionId);

      // Optimistic update (optional, but good for UX)
      // Actually, since we use onSnapshot, it will update automatically if we push to array

      const history = messages.map(m => ({ 
        role: m.role, 
        content: m.content
      }));

      // Use streaming for faster feedback
      let fullResponse = "";
      const modelPart = { role: 'model' as const, content: "", createdAt: new Date().toISOString() };
      
      // Add a placeholder message for the AI response
      setMessages(prev => [...prev, userPart, modelPart]);

      try {
        const stream = chatWithAIStream(text, history);
        for await (const chunk of stream) {
          fullResponse += chunk;
          setMessages(prev => {
            const newMessages = [...prev];
            const lastMsg = newMessages[newMessages.length - 1];
            if (lastMsg && lastMsg.role === 'model') {
              lastMsg.content = fullResponse;
            }
            return newMessages;
          });
        }
      } catch (streamError) {
        console.error("Streaming error:", streamError);
        fullResponse = "I apologize, but I encountered a disruption in the secure connection. Please ask your question again.";
        setMessages(prev => {
          const newMessages = [...prev];
          const lastMsg = newMessages[newMessages.length - 1];
          if (lastMsg && lastMsg.role === 'model' && !lastMsg.content) {
            lastMsg.content = fullResponse;
          }
          return newMessages;
        });
      }

      // Update Firestore after stream completes
      await updateDoc(chatDocRef, {
        messages: arrayUnion(userPart, { role: 'model', content: fullResponse, createdAt: new Date().toISOString() }),
        updatedAt: serverTimestamp()
      });

    } catch (error) {
      console.error("Chat Error:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleVoice = () => {
    if (isListening) {
      setIsListening(false);
      return;
    }

    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      alert("Speech recognition is not supported in this browser.");
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = 'en-PK';
    
    recognition.onstart = () => setIsListening(true);
    recognition.onend = () => setIsListening(false);
    recognition.onresult = (event: any) => {
      const transcript = event.results[0][0].transcript;
      setInput(transcript);
      handleSend(transcript);
    };

    recognition.start();
  };

  return (
    <div className="flex flex-col h-full overflow-hidden bg-transparent">
      {/* Welcome State */}
      {messages.length === 0 && !isLoading && (
        <div className="flex-1 flex flex-col items-center justify-center p-8 text-center space-y-6">
          <div className="w-20 h-20 bg-brand-emerald/20 rounded-3xl flex items-center justify-center text-brand-emerald shadow-2xl shadow-emerald-500/10 border border-brand-emerald/20">
            <Bot className="w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h2 className="text-2xl font-serif font-bold text-white">Legal Assistant Online</h2>
            <p className="text-slate-400 text-sm max-w-md mx-auto">
              As-salamu Alaykum! I am your AI legal advocate specialized in Pakistan's laws.
              Ask me about property, criminal code, family law or corporate regulations.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-lg">
            {['Inheritance laws in Pakistan', 'How to file a FIR?', 'Rent agreement clauses', 'Section 489-F PPC'].map((q) => (
              <button 
                key={q}
                onClick={() => handleSend(q)}
                className="p-3 bg-white/5 border border-white/10 rounded-xl text-xs text-slate-300 hover:bg-white/10 hover:text-white transition-all text-left truncate"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Chat Messages */}
      <div 
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar"
      >
        {messages.map((msg, i) => (
          <div 
            key={i} 
            className={cn(
              "flex gap-4 max-w-[90%] md:max-w-[80%]",
              msg.role === 'user' ? "ml-auto flex-row-reverse" : ""
            )}
          >
            <div className={cn(
              "shrink-0 w-8 h-8 rounded-full flex items-center justify-center text-[10px] font-bold uppercase border border-white/10",
              msg.role === 'user' ? "bg-blue-600 text-white" : "bg-emerald-500 text-brand-dark"
            )}>
              {msg.role === 'user' ? "ME" : "AI"}
            </div>
            
            <div className={cn(
              "p-4 rounded-3xl text-sm leading-relaxed border",
              msg.role === 'user' 
                ? "bg-emerald-600/20 text-white border-emerald-500/20 rounded-tr-none" 
                : "bg-white/5 text-slate-100 border-white/10 rounded-tl-none backdrop-blur-md shadow-xl"
            )}>
              <div className="markdown-body">
                <ReactMarkdown>{msg.content}</ReactMarkdown>
              </div>
              {msg.role === 'model' && i === 0 && (
                <div className="mt-4 pt-3 border-t border-white/10 text-[10px] text-emerald-400 font-medium urdu-text" style={{lineHeight: 1.5}}>
                  میں آپ کی قانونی مدد کیسے کر سکتا ہوں؟
                </div>
              )}
            </div>
          </div>
        ))}
        {isLoading && messages[messages.length - 1]?.content === "" && (
          <div className="flex gap-4">
             <div className="shrink-0 w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center text-brand-dark text-[10px] font-bold">
               AI
             </div>
             <div className="p-4 rounded-3xl bg-white/5 border border-white/10 rounded-tl-none flex items-center gap-3">
               <div className="flex gap-1">
                 <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-0"></div>
                 <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-150"></div>
                 <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce delay-300"></div>
               </div>
               <span className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">Consulting Laws...</span>
             </div>
          </div>
        )}
      </div>

      {/* Input Area */}
      <div className="p-6 bg-white/5 border-t border-white/10 backdrop-blur-md">
        <form 
          onSubmit={(e) => { e.preventDefault(); handleSend(); }}
          className="relative max-w-4xl mx-auto flex items-center gap-3"
        >
          <div className="relative flex-1">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSend();
                }
              }}
              placeholder="Ask about Sections, Acts, or Case Law..."
              className="w-full bg-white/5 border border-white/20 rounded-2xl px-6 py-4 pr-14 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-brand-emerald focus:ring-4 focus:ring-brand-emerald/10 transition-all resize-none min-h-[56px] max-h-32"
              rows={1}
            />
            <button
              type="button"
              onClick={toggleVoice}
              className={cn(
                "absolute right-3 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all",
                isListening ? "bg-red-500/20 text-red-500 animate-pulse" : "text-slate-400 hover:text-white hover:bg-white/10"
              )}
            >
              {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
          </div>
          
          <button
            type="submit"
            disabled={!input.trim() || isLoading}
            className="bg-brand-emerald text-brand-dark p-4 rounded-2xl hover:bg-emerald-400 disabled:opacity-30 disabled:cursor-not-allowed transition-all shadow-lg shadow-emerald-500/20 active:scale-95"
          >
            <Send className="w-5 h-5" />
          </button>
        </form>
        <div className="flex items-center justify-center gap-4 mt-4">
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest flex items-center gap-2">
            <Sparkles className="w-3 h-3 text-emerald-400" /> Powered by Gemini Research
          </p>
          <span className="w-1 h-1 bg-white/10 rounded-full"></span>
          <p className="text-[10px] text-slate-500 font-bold uppercase tracking-widest">
            Verified Jurisdiction: Pakistan
          </p>
        </div>
      </div>
    </div>
  );
}
