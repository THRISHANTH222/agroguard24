import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Sprout, Bug, Droplets, TrendingUp,
  ClipboardList, UserPlus, Leaf, LogOut, Globe
} from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';

export default function AppSidebar() {
  const location = useLocation();
  const { signOut, user } = useAuth();
  const { t, language, setLanguage } = useLanguage();
  const username = user?.email ? user.email.split('@')[0] : 'user';

  const navItems = [
    { to: '/', icon: UserPlus, label: t('farmSetup') },
    { to: '/dashboard', icon: LayoutDashboard, label: t('dashboard') },
    { to: '/tasks', icon: ClipboardList, label: t('tasks') },
    { to: '/crops', icon: Sprout, label: t('cropAdvisor') },
    { to: '/disease', icon: Bug, label: t('diseaseDetection') },
    { to: '/irrigation', icon: Droplets, label: t('irrigation') },
    { to: '/market', icon: TrendingUp, label: t('marketIntel') },
  ];

  const handleChangeLanguage = () => {
    localStorage.removeItem('agroguard-lang-selected');
    window.location.reload();
  };

  return (
    <aside className="fixed left-0 top-0 bottom-0 z-40 w-64 gradient-hero flex flex-col">
      <div className="p-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg gradient-earth flex items-center justify-center shadow-glow-primary">
          <Leaf className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-lg font-bold text-sidebar-foreground">AgroGuard</h1>
          <p className="text-xs text-sidebar-foreground/60 font-display">The team Revive Initiative</p>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = location.pathname === item.to;
          return (
            <NavLink key={item.to} to={item.to} className="block">
              <motion.div
                whileHover={{ x: 4 }}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-sidebar-accent text-sidebar-primary'
                    : 'text-sidebar-foreground/70 hover:text-sidebar-foreground hover:bg-sidebar-accent/50'
                }`}
              >
                <item.icon className="w-4.5 h-4.5" />
                {item.label}
                {isActive && (
                  <motion.div
                    layoutId="sidebar-indicator"
                    className="ml-auto w-1.5 h-1.5 rounded-full bg-sidebar-primary"
                  />
                )}
              </motion.div>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 m-3 rounded-lg bg-sidebar-accent/50 border border-sidebar-border">
        <p className="text-xs text-sidebar-foreground/60 truncate">@{username}</p>
        <div className="flex items-center justify-between mt-2">
          <button
            onClick={signOut}
            className="flex items-center gap-2 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors"
          >
            <LogOut className="w-3.5 h-3.5" /> {t('signOut')}
          </button>
          <button
            onClick={handleChangeLanguage}
            className="flex items-center gap-1 text-xs text-sidebar-foreground/70 hover:text-sidebar-foreground transition-colors"
            title={t('changeLanguage')}
          >
            <Globe className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
