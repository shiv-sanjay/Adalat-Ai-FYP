import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Gavel, LogIn, Scale, ShieldCheck, Mail, Lock, User, ArrowRight, Loader2 } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { cn } from '../../lib/utils';

export default function Login() {
  const { signIn, signUpWithEmail, signInWithEmail } = useAuth();
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const trimmedEmail = email.trim();
    try {
      if (isSignUp) {
        await signUpWithEmail(trimmedEmail, password, name);
      } else {
        await signInWithEmail(trimmedEmail, password);
      }
    } catch (err: any) {
      console.error("Auth error detail:", err);
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setLoading(true);
    setError(null);
    try {
      await signIn();
    } catch (err: any) {
      setError(err.message || "Google sign-in failed.");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen frosted-bg flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background Mesh */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-900/30 rounded-full blur-[120px]"></div>
      <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-900/20 rounded-full blur-[120px]"></div>

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-md w-full frosted-glass p-8 rounded-[2rem] shadow-2xl space-y-8 relative z-10"
      >
        <div className="text-center space-y-4">
          <motion.div 
            whileHover={{ rotate: 15 }}
            className="w-16 h-16 bg-brand-emerald rounded-2xl flex items-center justify-center mx-auto shadow-lg shadow-brand-emerald/20"
          >
            <Gavel className="w-8 h-8 text-brand-dark" />
          </motion.div>
          <div className="space-y-1">
            <h1 className="text-2xl font-serif font-bold text-white tracking-tight">Adalat AI</h1>
            <p className="text-slate-400 text-xs">Access Pakistan's Premium Legal Intelligence</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <AnimatePresence mode="wait">
            {isSignUp && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="space-y-1"
              >
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Full Name"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full bg-white/5 border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-emerald focus:ring-4 focus:ring-brand-emerald/10 transition-all"
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="space-y-1">
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="email"
                placeholder="Email Address"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-emerald focus:ring-4 focus:ring-brand-emerald/10 transition-all"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="relative">
              <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="password"
                placeholder="Password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border border-white/10 rounded-2xl pl-11 pr-4 py-3.5 text-sm text-white focus:outline-none focus:border-brand-emerald focus:ring-4 focus:ring-brand-emerald/10 transition-all"
              />
            </div>
          </div>

          {error && (
            <motion.p 
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              className="text-[10px] text-red-400 font-bold uppercase tracking-widest text-center"
            >
              {error}
            </motion.p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-white text-brand-dark font-bold py-4 rounded-2xl transition-all shadow-xl hover:bg-slate-100 disabled:opacity-50 flex items-center justify-center gap-3 relative overflow-hidden group"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <>
                <span className="relative z-10">{isSignUp ? "Create Legal Account" : "Access Toolkit"}</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </>
            )}
          </button>
        </form>

        <div className="relative">
          <div className="absolute inset-0 flex items-center">
            <div className="w-full border-t border-white/10"></div>
          </div>
          <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-[0.2em]">
            <span className="bg-[#0f172a] px-3 text-slate-500">Secure Access</span>
          </div>
        </div>

        <button
          type="button"
          onClick={handleGoogleSignIn}
          disabled={loading}
          className="w-full bg-white/5 hover:bg-white/10 text-white font-bold py-4 rounded-2xl border border-white/10 transition-all flex items-center justify-center gap-3"
        >
          <LogIn className="w-5 h-5 text-emerald-400" />
          Continue with Google
        </button>

        <div className="text-center space-y-4">
          <p className="text-xs text-slate-400">
            {isSignUp ? "Already a practitioner?" : "New to the platform?"}{" "}
            <button 
              onClick={() => setIsSignUp(!isSignUp)}
              className="text-brand-emerald font-bold hover:underline"
            >
              {isSignUp ? "Login instead" : "Create Account"}
            </button>
          </p>
          
          <p className="text-[10px] text-slate-600 italic px-4 leading-relaxed">
            By accessing this portal, you acknowledge that AI generates legal information which must be verified against current statutes.
          </p>
        </div>
      </motion.div>
    </div>
  );
}
