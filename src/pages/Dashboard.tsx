import React from 'react';
import {
  TrendingUp,
  TrendingDown,
  Target,
  Activity,
  DollarSign,
  Percent,
  AlertCircle,
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { useStore } from '../store/StoreContext';
import {
  calculateWinRate,
  calculateROI,
  calculateActiveRisk,
  calculateTotalPnL,
  getPnLDataPoints,
  formatCurrency,
  formatPercent,
  getLastBets,
} from '../utils/calculations';
import { STATUS_LABELS, SPORT_LABELS } from '../types';

export function Dashboard() {
  const { state, setTab } = useStore();
  const { settings, bets } = state;

  const currentBankroll = settings.bankroll.currentBankroll;
  const startingBankroll = settings.bankroll.startingBankroll;
  const totalPnL = calculateTotalPnL(bets);
  const winRate = calculateWinRate(bets);
  const roi = calculateROI(bets);
  const activeRisk = calculateActiveRisk(bets);
  const pnlData = getPnLDataPoints(bets, startingBankroll);
  const recentBets = getLastBets(bets, 4);

  const isProfitable = totalPnL >= 0;

  return (
    <div className="pb-20 space-y-4">
      {/* Header */}
      <div className="glass-panel p-4">
        <div className="flex items-center justify-between mb-1">
          <span className="text-slate-400 text-sm">Total Equity</span>
          <span className={`flex items-center gap-1 text-sm ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
            {isProfitable ? <TrendingUp size={16} /> : <TrendingDown size={16} />}
            {formatPercent((totalPnL / startingBankroll) * 100)}
          </span>
        </div>
        <div className="text-3xl font-bold text-slate-100 font-mono">
          {formatCurrency(currentBankroll)}
        </div>
        <div className={`text-sm font-mono ${isProfitable ? 'text-emerald-400' : 'text-red-400'}`}>
          {totalPnL >= 0 ? '+' : ''}{formatCurrency(totalPnL)} PnL
        </div>
      </div>

      {/* PnL Chart */}
      <div className="glass-panel p-4">
        <h3 className="text-sm font-medium text-slate-400 mb-3">Equity Curve</h3>
        <div className="h-48">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={pnlData}>
              <defs>
                <linearGradient id="colorPnL" x1="0" y1="0" x2="0" y2="1">
                  <stop
                    offset="5%"
                    stopColor={isProfitable ? '#10b981' : '#ef4444'}
                    stopOpacity={0.3}
                  />
                  <stop
                    offset="95%"
                    stopColor={isProfitable ? '#10b981' : '#ef4444'}
                    stopOpacity={0}
                  />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="date"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(value) => {
                  const date = new Date(value);
                  return `${date.getDate()}/${date.getMonth() + 1}`;
                }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#64748b', fontSize: 10 }}
                tickFormatter={(value) => `$${value}`}
                domain={['dataMin - 100', 'dataMax + 100']}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(71, 85, 105, 0.5)',
                  borderRadius: '8px',
                }}
                labelStyle={{ color: '#94a3b8' }}
                formatter={(value) => [`$${Number(value).toFixed(2)}`, 'Equity']}
              />
              <Area
                type="monotone"
                dataKey="cumulative"
                stroke={isProfitable ? '#10b981' : '#ef4444'}
                strokeWidth={2}
                fill="url(#colorPnL)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 gap-3">
        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Target className="text-emerald-400" size={18} />
            <span className="text-slate-400 text-sm">Win Rate</span>
          </div>
          <div className="text-2xl font-bold text-slate-100">
            {winRate.toFixed(1)}%
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Percent className="text-blue-400" size={18} />
            <span className="text-slate-400 text-sm">ROI</span>
          </div>
          <div className={`text-2xl font-bold ${roi >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>
            {formatPercent(roi)}
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <Activity className="text-amber-400" size={18} />
            <span className="text-slate-400 text-sm">Active Risk</span>
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">
            {formatCurrency(activeRisk)}
          </div>
        </div>

        <div className="glass-card p-4">
          <div className="flex items-center gap-2 mb-2">
            <DollarSign className="text-purple-400" size={18} />
            <span className="text-slate-400 text-sm">Total Bets</span>
          </div>
          <div className="text-2xl font-bold text-slate-100">
            {bets.length}
          </div>
        </div>
      </div>

      {/* Recent Operations */}
      <div className="glass-panel p-4">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-medium text-slate-400">Recent Bets</h3>
          <button
            onClick={() => setTab('ledger')}
            className="text-emerald-400 text-sm hover:text-emerald-300 transition-colors"
          >
            View All
          </button>
        </div>

        {recentBets.length === 0 ? (
          <div className="text-center py-8">
            <AlertCircle className="mx-auto text-slate-600 mb-2" size={32} />
            <p className="text-slate-500 text-sm">No bets yet</p>
            <button
              onClick={() => setTab('calculator')}
              className="mt-3 text-emerald-400 text-sm hover:text-emerald-300"
            >
              Place your first bet
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {recentBets.map((bet) => {
              const statusColors = {
                PENDING: 'bg-amber-500/20 text-amber-400',
                WON: 'bg-emerald-500/20 text-emerald-400',
                LOST: 'bg-red-500/20 text-red-400',
                VOID: 'bg-slate-500/20 text-slate-400',
              };

              return (
                <div
                  key={bet.id}
                  className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl"
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-slate-200 truncate">
                      {bet.eventName}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500">
                        {SPORT_LABELS[bet.sport]}
                      </span>
                      <span className="text-xs text-slate-600">•</span>
                      <span className="text-xs text-slate-500 font-mono">
                        @{bet.odds.toFixed(2)}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-mono text-slate-300">
                      ${bet.stake.toFixed(2)}
                    </span>
                    <span
                      className={`px-2 py-1 rounded-lg text-xs font-medium ${statusColors[bet.status]}`}
                    >
                      {STATUS_LABELS[bet.status]}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Quick Action */}
      <button
        onClick={() => setTab('calculator')}
        className="w-full glass-button py-4 text-lg font-semibold"
      >
        New Bet
      </button>
    </div>
  );
}

export default Dashboard;
