import React, { useState } from 'react';
import { Lock, Delete } from 'lucide-react';
import { useStore } from '../store/StoreContext';

export function PinLock() {
  const { state, dispatch, addToast } = useStore();
  const [pin, setPin] = useState<string[]>([]);
  const [error, setError] = useState(false);

  const handleDigit = (digit: string) => {
    if (pin.length < 4) {
      const newPin = [...pin, digit];
      setPin(newPin);
      setError(false);

      // Check PIN when complete
      if (newPin.length === 4) {
        const enteredPin = newPin.join('');
        if (enteredPin === state.settings.profile.pin) {
          dispatch({ type: 'SET_AUTHENTICATED', payload: true });
          addToast('success', `Welcome back, ${state.settings.profile.name}!`);
        } else {
          setError(true);
          setPin([]);
          // Vibrate on error
          if ('vibrate' in navigator) {
            navigator.vibrate([100, 50, 100]);
          }
        }
      }
    }
  };

  const handleDelete = () => {
    setPin(prev => prev.slice(0, -1));
    setError(false);
  };

  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'del'];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-6">
      {/* Lock Icon */}
      <div
        className={`w-20 h-20 rounded-full flex items-center justify-center mb-6 transition-all ${
          error
            ? 'bg-red-500/20 animate-shake'
            : 'bg-emerald-500/20'
        }`}
      >
        <Lock
          className={error ? 'text-red-400' : 'text-emerald-400'}
          size={36}
        />
      </div>

      {/* Title */}
      <h1 className="text-xl font-semibold text-slate-100 mb-2">
        Enter PIN
      </h1>
      <p className="text-slate-400 text-sm mb-8">
        Unlock SmartBet Terminal
      </p>

      {/* PIN Dots */}
      <div className="flex gap-4 mb-8">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className={`w-4 h-4 rounded-full transition-all ${
              pin.length > i
                ? error
                  ? 'bg-red-500'
                  : 'bg-emerald-500'
                : 'bg-slate-700'
            }`}
          />
        ))}
      </div>

      {/* Error Message */}
      {error && (
        <p className="text-red-400 text-sm mb-4 animate-fade-in">
          Incorrect PIN. Try again.
        </p>
      )}

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-4 max-w-xs">
        {digits.map((digit, i) => {
          if (digit === '') {
            return <div key={i} />;
          }
          if (digit === 'del') {
            return (
              <button
                key={i}
                onClick={handleDelete}
                className="w-16 h-16 rounded-full flex items-center justify-center text-slate-400 hover:bg-slate-800 transition-colors"
              >
                <Delete size={24} />
              </button>
            );
          }
          return (
            <button
              key={i}
              onClick={() => handleDigit(digit)}
              className="w-16 h-16 rounded-full bg-slate-800/50 border border-slate-700 text-2xl font-medium text-slate-200 hover:bg-slate-700 active:scale-95 transition-all"
            >
              {digit}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default PinLock;
