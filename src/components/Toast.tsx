import React from 'react';
import { CheckCircle, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { useStore } from '../store/StoreContext';

const iconMap = {
  success: <CheckCircle className="text-emerald-400" size={20} />,
  error: <XCircle className="text-red-400" size={20} />,
  warning: <AlertTriangle className="text-amber-400" size={20} />,
  info: <Info className="text-blue-400" size={20} />,
};

const bgMap = {
  success: 'bg-emerald-500/20 border-emerald-500/30',
  error: 'bg-red-500/20 border-red-500/30',
  warning: 'bg-amber-500/20 border-amber-500/30',
  info: 'bg-blue-500/20 border-blue-500/30',
};

export function ToastContainer() {
  const { state, dispatch } = useStore();
  const { toasts } = state;

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 left-4 md:left-auto md:w-80 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`flex items-center gap-3 p-4 rounded-xl border backdrop-blur-lg animate-fade-in ${bgMap[toast.type]}`}
        >
          {iconMap[toast.type]}
          <span className="flex-1 text-sm text-slate-200">{toast.message}</span>
          <button
            onClick={() => dispatch({ type: 'REMOVE_TOAST', payload: toast.id })}
            className="text-slate-400 hover:text-slate-200 transition-colors"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}

export default ToastContainer;
