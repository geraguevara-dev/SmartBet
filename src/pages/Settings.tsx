import React, { useState, useRef } from 'react';
import {
  User,
  Target,
  Shield,
  Download,
  Upload,
  Trash2,
  Lock,
  Unlock,
  ChevronRight,
  AlertTriangle,
  FileText,
  Database,
  Play,
  Dice5,
} from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { Modal } from '../components/Modal';
import {
  StrategyType,
  STRATEGY_LABELS,
  AppSettings,
  Bet,
} from '../types';
import { formatCurrency } from '../utils/calculations';

export function Settings() {
  const { state, dispatch, addToast } = useStore();
  const { settings, bets } = state;
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Modal states
  const [showStrategyModal, setShowStrategyModal] = useState(false);
  const [showRiskModal, setShowRiskModal] = useState(false);
  const [showPinModal, setShowPinModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showDevTools, setShowDevTools] = useState(false);

  // Form states
  const [strategyType, setStrategyType] = useState(settings.strategy.type);
  const [kellyFraction, setKellyFraction] = useState(settings.strategy.kellyFraction);
  const [flatAmount, setFlatAmount] = useState(settings.strategy.flatAmount);
  const [fixedPercent, setFixedPercent] = useState(settings.strategy.fixedPercent);

  const [dailyStopLoss, setDailyStopLoss] = useState(settings.risk.dailyStopLoss);
  const [maxBetCap, setMaxBetCap] = useState(settings.risk.maxBetCap);

  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');

  // Save strategy settings
  const saveStrategy = () => {
    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        strategy: {
          type: strategyType,
          kellyFraction,
          flatAmount,
          fixedPercent,
        },
      },
    });
    addToast('success', 'Strategy updated');
    setShowStrategyModal(false);
  };

  // Save risk settings
  const saveRisk = () => {
    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        risk: {
          ...settings.risk,
          dailyStopLoss,
          maxBetCap,
        },
      },
    });
    addToast('success', 'Risk settings updated');
    setShowRiskModal(false);
  };

  // Set PIN
  const setPin = () => {
    if (newPin.length !== 4) {
      addToast('error', 'PIN must be 4 digits');
      return;
    }
    if (newPin !== confirmPin) {
      addToast('error', 'PINs do not match');
      return;
    }

    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        profile: {
          ...settings.profile,
          pin: newPin,
        },
      },
    });
    addToast('success', 'PIN set successfully');
    setShowPinModal(false);
    setNewPin('');
    setConfirmPin('');
  };

  // Remove PIN
  const removePin = () => {
    dispatch({
      type: 'SET_SETTINGS',
      payload: {
        profile: {
          ...settings.profile,
          pin: undefined,
        },
      },
    });
    addToast('success', 'PIN removed');
  };

  // Export to CSV
  const exportCSV = () => {
    const headers = [
      'Event',
      'Sport',
      'Odds',
      'Probability',
      'Edge',
      'Stake',
      'Status',
      'PnL',
      'Date',
      'CLV',
    ];

    const rows = bets.map((bet) => {
      const pnl =
        bet.status === 'WON'
          ? bet.returnAmount !== undefined
            ? bet.returnAmount - bet.stake
            : bet.potentialWin - bet.stake
          : bet.status === 'LOST'
          ? -bet.stake
          : 0;

      return [
        `"${bet.eventName}"`,
        bet.sport,
        bet.odds,
        bet.probability,
        bet.edge,
        bet.stake,
        bet.status,
        pnl.toFixed(2),
        bet.createdAt,
        bet.clv || '',
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `smartbet_export_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();

    addToast('success', 'CSV exported');
  };

  // Export JSON backup
  const exportBackup = () => {
    const backup = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      settings,
      bets,
    };

    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = `smartbet_backup_${new Date().toISOString().split('T')[0]}.json`;
    a.click();

    addToast('success', 'Backup created');
  };

  // Import backup
  const importBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const backup = JSON.parse(event.target?.result as string);

        if (!backup.settings || !backup.bets) {
          throw new Error('Invalid backup file');
        }

        dispatch({
          type: 'IMPORT_DATA',
          payload: {
            settings: backup.settings as AppSettings,
            bets: backup.bets as Bet[],
          },
        });

        addToast('success', 'Backup restored');
      } catch (error) {
        addToast('error', 'Invalid backup file');
      }
    };
    reader.readAsText(file);

    // Reset file input
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Factory reset
  const factoryReset = () => {
    dispatch({ type: 'RESET_APP' });
    addToast('info', 'All data has been cleared');
    setShowResetModal(false);
  };

  // Dev tools - simulate results
  const simulateResults = () => {
    const pendingBets = bets.filter((b) => b.status === 'PENDING');
    if (pendingBets.length === 0) {
      addToast('info', 'No pending bets to simulate');
      return;
    }

    pendingBets.forEach((bet) => {
      const random = Math.random();
      const winProbability = bet.probability / 100;
      const status = random < winProbability ? 'WON' : 'LOST';

      dispatch({
        type: 'UPDATE_BET',
        payload: {
          id: bet.id,
          updates: {
            status,
            settledAt: new Date().toISOString(),
          },
        },
      });
    });

    addToast('success', `Simulated ${pendingBets.length} bets`);
  };

  const hasPin = Boolean(settings.profile.pin);

  return (
    <div className="pb-20 space-y-4">
      {/* Header */}
      <h1 className="text-xl font-bold text-slate-100">Settings</h1>

      {/* Profile Section */}
      <div className="glass-panel p-4">
        <h3 className="text-sm font-medium text-slate-400 mb-3">Profile</h3>
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-full bg-emerald-500/20 flex items-center justify-center">
            <User className="text-emerald-400" size={28} />
          </div>
          <div>
            <p className="text-lg font-semibold text-slate-100">
              {settings.profile.name}
            </p>
            <p className="text-sm text-slate-400">
              Member since{' '}
              {new Date(settings.profile.createdAt).toLocaleDateString()}
            </p>
          </div>
        </div>
      </div>

      {/* Strategy Section */}
      <button
        onClick={() => setShowStrategyModal(true)}
        className="w-full glass-panel p-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-500/20 flex items-center justify-center">
            <Target className="text-blue-400" size={20} />
          </div>
          <div>
            <p className="text-slate-200 font-medium">Betting Strategy</p>
            <p className="text-sm text-slate-400">
              {STRATEGY_LABELS[settings.strategy.type]}
            </p>
          </div>
        </div>
        <ChevronRight className="text-slate-400" size={20} />
      </button>

      {/* Risk Section */}
      <button
        onClick={() => setShowRiskModal(true)}
        className="w-full glass-panel p-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-red-500/20 flex items-center justify-center">
            <Shield className="text-red-400" size={20} />
          </div>
          <div>
            <p className="text-slate-200 font-medium">Risk Management</p>
            <p className="text-sm text-slate-400">
              Stop Loss: {settings.risk.dailyStopLoss}% • Max: {settings.risk.maxBetCap}%
            </p>
          </div>
        </div>
        <ChevronRight className="text-slate-400" size={20} />
      </button>

      {/* Security Section */}
      <button
        onClick={() => setShowPinModal(true)}
        className="w-full glass-panel p-4 flex items-center justify-between text-left"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-500/20 flex items-center justify-center">
            {hasPin ? (
              <Lock className="text-purple-400" size={20} />
            ) : (
              <Unlock className="text-purple-400" size={20} />
            )}
          </div>
          <div>
            <p className="text-slate-200 font-medium">PIN Protection</p>
            <p className="text-sm text-slate-400">
              {hasPin ? 'PIN enabled' : 'No PIN set'}
            </p>
          </div>
        </div>
        <ChevronRight className="text-slate-400" size={20} />
      </button>

      {/* Data Section */}
      <div className="glass-panel p-4 space-y-3">
        <h3 className="text-sm font-medium text-slate-400">Data Management</h3>

        <div className="grid grid-cols-2 gap-3">
          <button
            onClick={exportCSV}
            className="flex items-center gap-2 p-3 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <FileText size={18} />
            <span className="text-sm">Export CSV</span>
          </button>

          <button
            onClick={exportBackup}
            className="flex items-center gap-2 p-3 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
          >
            <Download size={18} />
            <span className="text-sm">Backup</span>
          </button>
        </div>

        <button
          onClick={() => fileInputRef.current?.click()}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors"
        >
          <Upload size={18} />
          <span className="text-sm">Restore from Backup</span>
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          onChange={importBackup}
          className="hidden"
        />

        <button
          onClick={() => setShowResetModal(true)}
          className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-red-500/10 text-red-400 hover:bg-red-500/20 transition-colors"
        >
          <Trash2 size={18} />
          <span className="text-sm">Factory Reset</span>
        </button>
      </div>

      {/* Dev Tools */}
      <div className="glass-panel p-4">
        <button
          onClick={() => setShowDevTools(!showDevTools)}
          className="w-full flex items-center justify-between"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 flex items-center justify-center">
              <Database className="text-amber-400" size={20} />
            </div>
            <p className="text-slate-200 font-medium">Developer Tools</p>
          </div>
          <ChevronRight
            className={`text-slate-400 transition-transform ${
              showDevTools ? 'rotate-90' : ''
            }`}
            size={20}
          />
        </button>

        {showDevTools && (
          <div className="mt-4 pt-4 border-t border-slate-700/50 space-y-3">
            <button
              onClick={simulateResults}
              className="w-full flex items-center justify-center gap-2 p-3 rounded-xl bg-amber-500/10 text-amber-400 hover:bg-amber-500/20 transition-colors"
            >
              <Dice5 size={18} />
              <span className="text-sm">Simulate All Pending Results</span>
            </button>
            <p className="text-xs text-slate-500 text-center">
              Randomly settles all pending bets based on stated probabilities
            </p>
          </div>
        )}
      </div>

      {/* Stats */}
      <div className="glass-card p-4 text-center">
        <p className="text-xs text-slate-500 mb-2">Total Bets Tracked</p>
        <p className="text-3xl font-bold text-slate-100">{bets.length}</p>
        <p className="text-xs text-slate-500 mt-2">
          Current Bankroll: {formatCurrency(settings.bankroll.currentBankroll)}
        </p>
      </div>

      {/* Strategy Modal */}
      <Modal
        isOpen={showStrategyModal}
        onClose={() => setShowStrategyModal(false)}
        title="Betting Strategy"
      >
        <div className="space-y-4">
          <div className="space-y-3">
            {(Object.keys(STRATEGY_LABELS) as StrategyType[]).map((type) => (
              <button
                key={type}
                onClick={() => setStrategyType(type)}
                className={`w-full p-4 rounded-xl text-left transition-all ${
                  strategyType === type
                    ? 'bg-emerald-500/20 border-2 border-emerald-500/50'
                    : 'bg-slate-800/50 border-2 border-transparent'
                }`}
              >
                <span className="font-medium text-slate-100">
                  {STRATEGY_LABELS[type]}
                </span>
              </button>
            ))}
          </div>

          {strategyType === 'KELLY' && (
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Kelly Fraction: {(kellyFraction * 100).toFixed(0)}%
              </label>
              <input
                type="range"
                value={kellyFraction * 100}
                onChange={(e) => setKellyFraction(parseInt(e.target.value) / 100)}
                min="10"
                max="100"
                step="5"
                className="w-full"
              />
            </div>
          )}

          {strategyType === 'FLAT' && (
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Fixed Bet Amount
              </label>
              <input
                type="number"
                value={flatAmount}
                onChange={(e) => setFlatAmount(parseFloat(e.target.value) || 0)}
                className="w-full glass-input px-4 py-2"
                min="1"
              />
            </div>
          )}

          {strategyType === 'FIXED_PERCENT' && (
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Bet Percentage: {fixedPercent}%
              </label>
              <input
                type="range"
                value={fixedPercent}
                onChange={(e) => setFixedPercent(parseInt(e.target.value))}
                min="1"
                max="10"
                className="w-full"
              />
            </div>
          )}

          <button onClick={saveStrategy} className="w-full glass-button py-3">
            Save Strategy
          </button>
        </div>
      </Modal>

      {/* Risk Modal */}
      <Modal
        isOpen={showRiskModal}
        onClose={() => setShowRiskModal(false)}
        title="Risk Management"
      >
        <div className="space-y-4">
          <div>
            <label className="text-sm text-slate-400 mb-2 block">
              Daily Stop Loss: {dailyStopLoss}%
            </label>
            <input
              type="range"
              value={dailyStopLoss}
              onChange={(e) => setDailyStopLoss(parseInt(e.target.value))}
              min="5"
              max="30"
              className="w-full"
            />
            <p className="text-xs text-slate-500 mt-1">
              Locks betting when daily loss exceeds this % of bankroll
            </p>
          </div>

          <div>
            <label className="text-sm text-slate-400 mb-2 block">
              Max Bet Cap: {maxBetCap}%
            </label>
            <input
              type="range"
              value={maxBetCap}
              onChange={(e) => setMaxBetCap(parseInt(e.target.value))}
              min="1"
              max="20"
              className="w-full"
            />
            <p className="text-xs text-slate-500 mt-1">
              Maximum stake as % of current bankroll
            </p>
          </div>

          <button onClick={saveRisk} className="w-full glass-button py-3">
            Save Risk Settings
          </button>
        </div>
      </Modal>

      {/* PIN Modal */}
      <Modal
        isOpen={showPinModal}
        onClose={() => setShowPinModal(false)}
        title="PIN Protection"
      >
        <div className="space-y-4">
          {hasPin ? (
            <>
              <p className="text-sm text-slate-400">
                PIN protection is currently enabled. You can remove it or set a
                new one.
              </p>
              <button
                onClick={removePin}
                className="w-full glass-button-secondary py-3"
              >
                Remove PIN
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-400">
                Set a 4-digit PIN to protect access to your SmartBet terminal.
              </p>

              <div>
                <label className="text-sm text-slate-400 mb-2 block">
                  New PIN
                </label>
                <input
                  type="password"
                  value={newPin}
                  onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 digits"
                  className="w-full glass-input px-4 py-2 text-center text-xl tracking-widest"
                  maxLength={4}
                  inputMode="numeric"
                />
              </div>

              <div>
                <label className="text-sm text-slate-400 mb-2 block">
                  Confirm PIN
                </label>
                <input
                  type="password"
                  value={confirmPin}
                  onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4 digits"
                  className="w-full glass-input px-4 py-2 text-center text-xl tracking-widest"
                  maxLength={4}
                  inputMode="numeric"
                />
              </div>

              <button
                onClick={setPin}
                disabled={newPin.length !== 4 || confirmPin.length !== 4}
                className="w-full glass-button py-3"
              >
                Set PIN
              </button>
            </>
          )}
        </div>
      </Modal>

      {/* Reset Modal */}
      <Modal
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        title="Factory Reset"
      >
        <div className="space-y-4">
          <div className="flex items-center gap-3 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
            <AlertTriangle className="text-red-400 flex-shrink-0" size={24} />
            <p className="text-sm text-red-400">
              This will permanently delete all your data including betting
              history, settings, and stats. This action cannot be undone.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={() => setShowResetModal(false)}
              className="flex-1 glass-button-secondary py-3"
            >
              Cancel
            </button>
            <button
              onClick={factoryReset}
              className="flex-1 bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl py-3 font-medium hover:bg-red-500/30 transition-colors"
            >
              Reset Everything
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default Settings;
