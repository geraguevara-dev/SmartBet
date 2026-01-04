import React from 'react';
import {
  LayoutDashboard,
  Calculator,
  BookOpen,
  BarChart3,
  Settings,
} from 'lucide-react';
import { useActiveTab } from '../store/StoreContext';
import { TabType } from '../types';

interface NavItem {
  id: TabType;
  label: string;
  icon: React.ReactNode;
}

const navItems: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={22} /> },
  { id: 'calculator', label: 'Bet', icon: <Calculator size={22} /> },
  { id: 'ledger', label: 'Ledger', icon: <BookOpen size={22} /> },
  { id: 'analytics', label: 'Analytics', icon: <BarChart3 size={22} /> },
  { id: 'settings', label: 'Settings', icon: <Settings size={22} /> },
];

export function Navigation() {
  const { activeTab, setTab } = useActiveTab();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 bg-slate-900/90 backdrop-blur-lg border-t border-slate-700/50 safe-area-bottom">
      <div className="flex justify-around items-center h-16 max-w-lg mx-auto px-2">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex flex-col items-center justify-center w-16 h-14 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'text-emerald-400 bg-emerald-500/10'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <span className={isActive ? 'scale-110 transition-transform' : ''}>
                {item.icon}
              </span>
              <span className="text-[10px] mt-1 font-medium">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export default Navigation;
