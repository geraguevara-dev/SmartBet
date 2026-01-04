import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  ChevronDown,
  Edit3,
  Trash2,
  TrendingUp,
  TrendingDown,
  Clock,
  CheckCircle,
  XCircle,
  MinusCircle,
} from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { Modal } from '../components/Modal';
import {
  Bet,
  BetStatus,
  STATUS_LABELS,
  SPORT_LABELS,
} from '../types';
import {
  calculateBetProfit,
  calculateROI,
  calculateCLV,
  formatCurrency,
  formatPercent,
} from '../utils/calculations';

type FilterType = 'ALL' | BetStatus;

const filterOptions: { value: FilterType; label: string }[] = [
  { value: 'ALL', label: 'All Bets' },
  { value: 'PENDING', label: 'In Play' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
  { value: 'VOID', label: 'Void' },
];

export function Ledger() {
  const { state, updateBet, deleteBet, settleBet, addToast } = useStore();
  const { bets } = state;

  const [filter, setFilter] = useState<FilterType>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [selectedBet, setSelectedBet] = useState<Bet | null>(null);
  const [showSettleModal, setShowSettleModal] = useState(false);

  // Settlement form state
  const [settleStatus, setSettleStatus] = useState<BetStatus>('WON');
  const [closingOdds, setClosingOdds] = useState('');
  const [returnAmount, setReturnAmount] = useState('');
  const [notes, setNotes] = useState('');

  // Filter and search bets
  const filteredBets = useMemo(() => {
    let result = [...bets];

    // Apply status filter
    if (filter !== 'ALL') {
      result = result.filter((bet) => bet.status === filter);
    }

    // Apply search
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter((bet) =>
        bet.eventName.toLowerCase().includes(query)
      );
    }

    // Sort by date (newest first)
    result.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    return result;
  }, [bets, filter, searchQuery]);

  // Calculate stats for filtered bets
  const stats = useMemo(() => {
    const settledBets = filteredBets.filter((b) => b.status !== 'PENDING');
    const totalStake = settledBets.reduce((sum, b) => sum + b.stake, 0);
    const pnl = settledBets.reduce((sum, b) => sum + calculateBetProfit(b), 0);
    const roi = totalStake > 0 ? (pnl / totalStake) * 100 : 0;

    return { pnl, roi, count: filteredBets.length };
  }, [filteredBets]);

  // Open settle modal
  const openSettleModal = (bet: Bet) => {
    setSelectedBet(bet);
    setSettleStatus('WON');
    setClosingOdds(bet.odds.toString());
    setReturnAmount('');
    setNotes(bet.notes || '');
    setShowSettleModal(true);
  };

  // Handle settlement
  const handleSettle = () => {
    if (!selectedBet) return;

    const closing = closingOdds ? parseFloat(closingOdds) : undefined;
    const customReturn = returnAmount ? parseFloat(returnAmount) : undefined;

    settleBet(selectedBet.id, settleStatus, closing, customReturn);

    if (notes !== selectedBet.notes) {
      updateBet(selectedBet.id, { notes });
    }

    setShowSettleModal(false);
    setSelectedBet(null);
  };

  // Handle delete
  const handleDelete = (betId: string) => {
    if (confirm('Are you sure you want to delete this bet?')) {
      deleteBet(betId);
    }
  };

  const statusIcons = {
    PENDING: <Clock className="text-amber-400" size={16} />,
    WON: <CheckCircle className="text-emerald-400" size={16} />,
    LOST: <XCircle className="text-red-400" size={16} />,
    VOID: <MinusCircle className="text-slate-400" size={16} />,
  };

  const statusColors = {
    PENDING: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    WON: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
    LOST: 'bg-red-500/20 text-red-400 border-red-500/30',
    VOID: 'bg-slate-500/20 text-slate-400 border-slate-500/30',
  };

  return (
    <div className="pb-20 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-100">Bet Ledger</h1>
        <div
          className={`px-3 py-1 rounded-lg text-sm font-mono ${
            stats.pnl >= 0
              ? 'bg-emerald-500/20 text-emerald-400'
              : 'bg-red-500/20 text-red-400'
          }`}
        >
          {formatCurrency(stats.pnl)}
        </div>
      </div>

      {/* Search and Filter */}
      <div className="flex gap-2">
        <div className="flex-1 relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            size={18}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search events..."
            className="w-full glass-input pl-10 pr-4 py-2.5"
          />
        </div>
        <button
          onClick={() => setShowFilters(!showFilters)}
          className={`glass-input px-4 flex items-center gap-2 ${
            filter !== 'ALL' ? 'border-emerald-500/30' : ''
          }`}
        >
          <Filter size={18} />
          <ChevronDown
            size={16}
            className={`transition-transform ${showFilters ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      {/* Filter Options */}
      {showFilters && (
        <div className="flex gap-2 flex-wrap animate-fade-in">
          {filterOptions.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                setFilter(option.value);
                setShowFilters(false);
              }}
              className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                filter === option.value
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}

      {/* Stats Bar */}
      <div className="glass-card p-3 flex justify-around">
        <div className="text-center">
          <p className="text-xs text-slate-500">Bets</p>
          <p className="text-lg font-mono text-slate-200">{stats.count}</p>
        </div>
        <div className="w-px bg-slate-700" />
        <div className="text-center">
          <p className="text-xs text-slate-500">PnL</p>
          <p
            className={`text-lg font-mono ${
              stats.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatCurrency(stats.pnl)}
          </p>
        </div>
        <div className="w-px bg-slate-700" />
        <div className="text-center">
          <p className="text-xs text-slate-500">ROI</p>
          <p
            className={`text-lg font-mono ${
              stats.roi >= 0 ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {formatPercent(stats.roi)}
          </p>
        </div>
      </div>

      {/* Bets List */}
      <div className="space-y-2">
        {filteredBets.length === 0 ? (
          <div className="glass-panel p-8 text-center">
            <p className="text-slate-500">No bets found</p>
          </div>
        ) : (
          filteredBets.map((bet) => {
            const profit = calculateBetProfit(bet);
            const isPending = bet.status === 'PENDING';

            return (
              <div
                key={bet.id}
                className="glass-card p-4 animate-fade-in"
              >
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-200 truncate">
                      {bet.eventName}
                    </p>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-500">
                        {SPORT_LABELS[bet.sport]}
                      </span>
                      <span className="text-xs text-slate-600">•</span>
                      <span className="text-xs text-slate-500">
                        {new Date(bet.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                  </div>
                  <div
                    className={`flex items-center gap-1 px-2 py-1 rounded-lg text-xs border ${
                      statusColors[bet.status]
                    }`}
                  >
                    {statusIcons[bet.status]}
                    {STATUS_LABELS[bet.status]}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center mb-3">
                  <div>
                    <p className="text-xs text-slate-500">Odds</p>
                    <p className="text-sm font-mono text-slate-300">
                      {bet.odds.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Edge</p>
                    <p
                      className={`text-sm font-mono ${
                        bet.edge > 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatPercent(bet.edge)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Stake</p>
                    <p className="text-sm font-mono text-slate-300">
                      ${bet.stake.toFixed(2)}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">
                      {isPending ? 'Potential' : 'PnL'}
                    </p>
                    <p
                      className={`text-sm font-mono ${
                        isPending
                          ? 'text-slate-300'
                          : profit >= 0
                          ? 'text-emerald-400'
                          : 'text-red-400'
                      }`}
                    >
                      {isPending
                        ? `$${bet.potentialWin.toFixed(2)}`
                        : `${profit >= 0 ? '+' : ''}$${profit.toFixed(2)}`}
                    </p>
                  </div>
                </div>

                {/* CLV if available */}
                {bet.clv !== undefined && (
                  <div className="flex items-center gap-2 mb-3 text-xs">
                    <span className="text-slate-500">CLV:</span>
                    <span
                      className={`font-mono ${
                        bet.clv >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatPercent(bet.clv)}
                    </span>
                    {bet.closingOdds && (
                      <span className="text-slate-600">
                        (Closing: {bet.closingOdds.toFixed(2)})
                      </span>
                    )}
                  </div>
                )}

                {/* Notes */}
                {bet.notes && (
                  <p className="text-xs text-slate-500 italic mb-3">
                    "{bet.notes}"
                  </p>
                )}

                {/* Actions */}
                <div className="flex gap-2 pt-2 border-t border-slate-700/50">
                  <button
                    onClick={() => openSettleModal(bet)}
                    className="flex-1 flex items-center justify-center gap-2 py-2 rounded-lg bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors text-sm"
                  >
                    <Edit3 size={14} />
                    {isPending ? 'Settle' : 'Edit'}
                  </button>
                  <button
                    onClick={() => handleDelete(bet.id)}
                    className="p-2 rounded-lg bg-slate-800 text-red-400 hover:bg-red-500/20 transition-colors"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Settle/Edit Modal */}
      <Modal
        isOpen={showSettleModal}
        onClose={() => setShowSettleModal(false)}
        title={selectedBet?.status === 'PENDING' ? 'Settle Bet' : 'Edit Bet'}
      >
        {selectedBet && (
          <div className="space-y-4">
            <div className="bg-slate-800/50 rounded-xl p-3">
              <p className="text-sm text-slate-200">{selectedBet.eventName}</p>
              <p className="text-xs text-slate-500 mt-1">
                {SPORT_LABELS[selectedBet.sport]} • @{selectedBet.odds.toFixed(2)}
              </p>
            </div>

            {/* Status Selection */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Result
              </label>
              <div className="grid grid-cols-3 gap-2">
                {(['WON', 'LOST', 'VOID'] as BetStatus[]).map((status) => (
                  <button
                    key={status}
                    onClick={() => setSettleStatus(status)}
                    className={`py-3 rounded-xl text-sm font-medium transition-all ${
                      settleStatus === status
                        ? statusColors[status] + ' border'
                        : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {STATUS_LABELS[status]}
                  </button>
                ))}
              </div>
            </div>

            {/* Closing Odds */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Closing Odds (for CLV)
              </label>
              <input
                type="number"
                value={closingOdds}
                onChange={(e) => setClosingOdds(e.target.value)}
                placeholder={selectedBet.odds.toString()}
                className="w-full glass-input px-4 py-2"
                min="1.01"
                step="0.01"
              />
            </div>

            {/* Custom Return Amount */}
            {settleStatus === 'WON' && (
              <div>
                <label className="text-sm text-slate-400 mb-2 block">
                  Custom Return (optional)
                </label>
                <input
                  type="number"
                  value={returnAmount}
                  onChange={(e) => setReturnAmount(e.target.value)}
                  placeholder={`Default: ${selectedBet.potentialWin.toFixed(2)}`}
                  className="w-full glass-input px-4 py-2"
                  min="0"
                  step="0.01"
                />
                <p className="text-xs text-slate-500 mt-1">
                  Use for half-wins or cash-outs
                </p>
              </div>
            )}

            {/* Notes */}
            <div>
              <label className="text-sm text-slate-400 mb-2 block">
                Notes
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add notes about this bet..."
                className="w-full glass-input px-4 py-2 h-20 resize-none"
              />
            </div>

            <button
              onClick={handleSettle}
              className="w-full glass-button py-3"
            >
              {selectedBet.status === 'PENDING' ? 'Settle Bet' : 'Update Bet'}
            </button>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default Ledger;
