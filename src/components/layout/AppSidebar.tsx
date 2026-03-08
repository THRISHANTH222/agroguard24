import { NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  LayoutDashboard, Sprout, Bug, Droplets, TrendingUp,
  ClipboardList, Bot, UserPlus, Leaf
} from 'lucide-react';

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/agents', icon: Bot, label: 'AI Agents' },
  { to: '/tasks', icon: ClipboardList, label: 'Tasks' },
  { to: '/crops', icon: Sprout, label: 'Crop Advisor' },
  { to: '/disease', icon: Bug, label: 'Disease Detection' },
  { to: '/irrigation', icon: Droplets, label: 'Irrigation' },
  { to: '/market', icon: TrendingUp, label: 'Market Intel' },
  { to: '/register', icon: UserPlus, label: 'Farm Setup' },
];

export default function AppSidebar() {
  const location = useLocation();

  return (
    <aside className="fixed left-0 top-0 bottom-0 z-40 w-64 gradient-hero flex flex-col">
      <div className="p-5 flex items-center gap-3">
        <div className="w-10 h-10 rounded-lg gradient-earth flex items-center justify-center shadow-glow-primary">
          <Leaf className="w-5 h-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-display text-lg font-bold text-sidebar-foreground">AgroGuard</h1>
          <p className="text-xs text-sidebar-foreground/60 font-display">AI Platform</p>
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
        <p className="text-xs text-sidebar-foreground/60 font-display">System Status</p>
        <div className="flex items-center gap-2 mt-1">
          <span className="w-2 h-2 rounded-full bg-success animate-pulse-dot" />
          <span className="text-xs text-sidebar-foreground/80">All agents operational</span>
        </div>
      </div>
    </aside>
  );
}
