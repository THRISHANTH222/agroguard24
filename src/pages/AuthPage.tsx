import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Lock, Loader2, UserPlus, LogIn, User } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

const USERNAME_EMAIL_DOMAIN = 'users.agroguard.local';
const normalizeUsername = (value: string) => value.trim().toLowerCase();
const usernameToEmail = (username: string) => `${username}@${USERNAME_EMAIL_DOMAIN}`;
const isValidUsername = (username: string) => /^[a-z0-9._-]{3,30}$/.test(username);
const isValidEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const loginIdToEmail = (value: string) => isValidEmail(value) ? value : usernameToEmail(value);

export default function AuthPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useLanguage();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => { if (user) navigate('/', { replace: true }); }, [user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedUsername = normalizeUsername(username);
    if (!isValidUsername(normalizedUsername) && !isValidEmail(normalizedUsername)) { toast.error('Enter a valid username or email address'); return; }
    if (password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const email = loginIdToEmail(normalizedUsername);
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        toast.success(t('welcomeBack'));
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: window.location.origin } });
        if (error) throw error;
        if (!data.session) { toast.success(t('accountCreatedSignIn')); setIsLogin(true); setPassword(''); }
        else { toast.success(t('accountCreated')); }
      }
    } catch (err: any) { toast.error(err?.message || t('authFailed')); }
    finally { setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="w-16 h-16 rounded-2xl gradient-earth flex items-center justify-center shadow-glow-primary mx-auto mb-4">
            <Leaf className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-3xl font-bold text-foreground">AgroGuard</h1>
          <p className="text-muted-foreground mt-1 font-display">{t('signInSubtitle')}</p>
        </div>
        <div className="rounded-xl border border-border gradient-card shadow-elevated p-6">
          <div className="flex rounded-lg bg-muted p-1 mb-6">
            <button onClick={() => setIsLogin(true)} className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${isLogin ? 'bg-background text-foreground shadow-card' : 'text-muted-foreground'}`}>{t('signIn')}</button>
            <button onClick={() => setIsLogin(false)} className={`flex-1 py-2 text-sm font-medium rounded-md transition-colors ${!isLogin ? 'bg-background text-foreground shadow-card' : 'text-muted-foreground'}`}>{t('signUp')}</button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><User className="w-4 h-4 text-primary" /> {t('username')} / Email</label>
              <input type="text" value={username} onChange={(e) => setUsername(e.target.value)} required placeholder="e.g., farm_owner01 or farmer@example.com" autoComplete="username" className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
              <p className="text-xs text-muted-foreground mt-1">Use a username (3-30 chars) or your email address</p>
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm font-medium text-foreground mb-2"><Lock className="w-4 h-4 text-primary" /> {t('password')}</label>
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" autoComplete={isLogin ? 'current-password' : 'new-password'} className="w-full px-4 py-2.5 rounded-lg border border-input bg-background text-foreground placeholder:text-muted-foreground/50 focus:outline-none focus:ring-2 focus:ring-ring text-sm" />
            </div>
            <button type="submit" disabled={loading} className="w-full py-3 rounded-lg bg-primary text-primary-foreground font-display font-semibold text-sm hover:bg-primary/90 shadow-glow-primary transition-colors disabled:opacity-50 flex items-center justify-center gap-2">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> {t('processing')}</> : isLogin ? <><LogIn className="w-4 h-4" /> {t('signIn')}</> : <><UserPlus className="w-4 h-4" /> {t('createAccount')}</>}
            </button>
          </form>
        </div>
      </motion.div>
    </div>
  );
}
