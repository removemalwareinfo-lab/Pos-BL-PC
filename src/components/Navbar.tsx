import React from 'react';
import { 
  ShoppingBag, 
  Package, 
  Receipt, 
  Users, 
  Clock, 
  Database, 
  Keyboard, 
  ShieldCheck, 
  DollarSign 
} from 'lucide-react';
import { Shift } from '../types';

interface NavbarProps {
  activeTab: 'pos' | 'inventory' | 'sales' | 'customers' | 'shift' | 'backup';
  setActiveTab: (tab: 'pos' | 'inventory' | 'sales' | 'customers' | 'shift' | 'backup') => void;
  shift: Shift;
  onOpenShortcuts: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ 
  activeTab, 
  setActiveTab, 
  shift, 
  onOpenShortcuts 
}) => {
  return (
    <header className="flex items-center justify-between gap-8 px-6 py-3.5 bg-slate-900 text-white border-b border-slate-800 shadow-md select-none shrink-0">
      {/* Zone 1: Single text element wordmark */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-inner font-bold text-lg">
          N
        </div>
        <div>
          <span className="text-lg font-bold tracking-tight text-white whitespace-nowrap">
            NexusPOS
          </span>
          <span className="text-xs text-indigo-400 font-medium block -mt-1">
            Enterprise Desktop
          </span>
        </div>
      </div>

      {/* Zone 2: Navigation Links */}
      <nav className="hidden lg:flex items-center gap-1 bg-slate-800/80 p-1 rounded-xl border border-slate-700/50">
        <button
          onClick={() => setActiveTab('pos')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'pos'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <ShoppingBag className="w-3.5 h-3.5" />
          POS Register
        </button>

        <button
          onClick={() => setActiveTab('inventory')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'inventory'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <Package className="w-3.5 h-3.5" />
          Inventory
        </button>

        <button
          onClick={() => setActiveTab('sales')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'sales'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <Receipt className="w-3.5 h-3.5" />
          Sales & Orders
        </button>

        <button
          onClick={() => setActiveTab('customers')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'customers'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          Customers
        </button>

        <button
          onClick={() => setActiveTab('shift')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'shift'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          Shift & Register
        </button>

        <button
          onClick={() => setActiveTab('backup')}
          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
            activeTab === 'backup'
              ? 'bg-indigo-600 text-white shadow-sm'
              : 'text-slate-300 hover:text-white hover:bg-slate-700/50'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          Backups & DB
        </button>
      </nav>

      {/* Zone 3: Primary Action & Status */}
      <div className="flex items-center gap-3 shrink-0">
        <button
          onClick={onOpenShortcuts}
          title="Keyboard Shortcuts (F1-F7)"
          className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs border border-slate-700 transition-colors"
        >
          <Keyboard className="w-3.5 h-3.5 text-indigo-400" />
          <span>Shortcuts</span>
        </button>

        <div className="flex items-center gap-2 px-3 py-1.5 bg-emerald-950/60 border border-emerald-800/60 rounded-lg text-emerald-400 text-xs font-medium">
          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Offline Mode Active</span>
        </div>

        <div className="hidden xl:flex items-center gap-2 pl-3 border-l border-slate-800 text-right text-xs">
          <div>
            <div className="font-medium text-slate-200">{shift.cashierName}</div>
            <div className="text-slate-400 text-[10px]">Float: ${shift.openingFloat.toFixed(2)}</div>
          </div>
        </div>
      </div>
    </header>
  );
};
