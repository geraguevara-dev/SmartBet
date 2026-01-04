import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Zap,
  AlertTriangle,
  ChevronDown,
  Calculator as CalcIcon,
  Shuffle,
  Sparkles,
  X,
  Check,
  Info,
} from 'lucide-react';
import { useStore } from '../store/StoreContext';
import { Modal } from '../components/Modal';
import {
  SportType,
  SPORT_LABELS,
  STRATEGY_LABELS,
  MockEvent,
} from '../types';
import {
  calculateEdge,
  calculateStake,
  calculatePotentialWin,
  formatCurrency,
  formatPercent,
  americanToDecimal,
  removeMargin,
} from '../utils/calculations';
import { searchEvents } from '../services/mockEvents';
import { analyzeBet, AIAnalysis } from '../services/aiPsychologist';

export function Calculator() {
  const { state, addBet, addToast } = useStore();
  const { settings, bets } = state;

  // Form state
  const [eventName, setEventName] = useState('');
  const [sport, setSport] = useState<SportType>('FOOTBALL');
  const [odds, setOdds] = useState<string>('2.00');
  const [probability, setProbability] = useState(50);
  const [isFunBet, setIsFunBet] = useState(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<MockEvent[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Tool modals
  const [showMarginRemover, setShowMarginRemover] = useState(false);
  const [showOddsConverter, setShowOddsConverter] = useState(false);

  // Margin Remover state
  const [marginOdds, setMarginOdds] = useState(['', '', '']);
  const [fairOdds, setFairOdds] = useState<number[]>([]);

  // Odds Converter state
  const [americanOdds, setAmericanOdds] = useState('');
  const [convertedDecimal, setConvertedDecimal] = useState<number | null>(null);

  // AI Analysis
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysis | null>(null);
  const [showAiWarnings, setShowAiWarnings] = useState(false);

  // Calculations
  const oddsNum = parseFloat(odds) || 0;
  const edge = calculateEdge(probability, oddsNum);
  const stake = calculateStake(
    settings.strategy,
    settings.risk,
    settings.bankroll.currentBankroll,
    probability,
    oddsNum,
    isFunBet
  );
  const potentialWin = calculatePotentialWin(stake, oddsNum);
  const isPositiveEdge = edge > 0;

  // Search events
  useEffect(() => {
    if (searchQuery.length >= 2) {
      setIsSearching(true);
      searchEvents(searchQuery).then((results) => {
        setSearchResults(results);
        setIsSearching(false);
      });
    } else {
      setSearchResults([]);
    }
  }, [searchQuery]);

  // Run AI analysis when stake changes
  useEffect(() => {
    if (stake > 0) {
      const analysis = analyzeBet(bets, settings, stake, isFunBet);
      setAiAnalysis(analysis);
    }
  }, [stake, isFunBet, bets, settings]);

  // Select event from search
  const selectEvent = (event: MockEvent) => {
    setEventName(event.name);
    setSport(event.sport);
    setOdds(event.odds.toFixed(2));
    setShowSearch(false);
    setSearchQuery('');
  };

  // Calculate margin removal
  const calculateMarginRemoval = () => {
    const oddsValues = marginOdds
      .filter((o) => o && parseFloat(o) > 1)
      .map((o) => parseFloat(o));
    if (oddsValues.length >= 2) {
      const fair = removeMargin(oddsValues);
      setFairOdds(fair);
    }
  };

  // Convert American to Decimal
  const convertOdds = () => {
    const american = parseInt(americanOdds);
    if (!isNaN(american) && american !== 0) {
      setConvertedDecimal(americanToDecimal(american));
    }
  };

  // Place bet
  const placeBet = () => {
    if (!eventName.trim()) {
      addToast('error', 'Please enter an event name');
      return;
    }
    if (oddsNum <= 1) {
      addToast('error', 'Odds must be greater than 1.00');
      return;
    }
    if (stake <= 0) {
      addToast('error', 'Stake must be greater than 0');
      return;
    }
    if (aiAnalysis && !aiAnalysis.canPlaceBet) {
      addToast('error', 'Bet blocked by risk controls');
      return;
    }

    addBet({
      eventName: eventName.trim(),
      sport,
      odds: oddsNum,
      probability,
      edge: Math.round(edge * 10000) / 100,
      stake,
      potentialWin,
      status: 'PENDING',
      isFunBet,
    });

    // Reset form
    setEventName('');
    setOdds('2.00');
    setProbability(50);
    setIsFunBet(false);
  };

  const hasWarnings = aiAnalysis && aiAnalysis.warnings.length > 0;
  const isBlocked = aiAnalysis && !aiAnalysis.canPlaceBet;

  return (
    <div className="pb-20 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-100">Decision Core</h1>
          <p className="text-sm text-slate-400">
            {STRATEGY_LABELS[settings.strategy.type]} Strategy
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowMarginRemover(true)}
            className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            title="Margin Remover"
          >
            <Shuffle size={20} />
          </button>
          <button
            onClick={() => setShowOddsConverter(true)}
            className="p-2 rounded-lg bg-slate-800 text-slate-400 hover:text-slate-200 transition-colors"
            title="Odds Converter"
          >
            <CalcIcon size={20} />
          </button>
        </div>
      </div>

      {/* Event Search / Input */}
      <div className="glass-panel p-4 space-y-4">
        <div className="relative">
          <button
            onClick={() => setShowSearch(!showSearch)}
            className="w-full glass-input px-4 py-3 text-left flex items-center justify-between"
          >
            <span className={eventName ? 'text-slate-100' : 'text-slate-500'}>
              {eventName || 'Search or enter event...'}
            </span>
            <Search size={18} className="text-slate-400" />
          </button>

          {showSearch && (
            <div className="absolute top-full left-0 right-0 mt-2 glass-panel p-2 z-20 max-h-64 overflow-y-auto">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search events..."
                className="w-full glass-input px-4 py-2 mb-2"
                autoFocus
              />
              <input
                type="text"
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Or type manually..."
                className="w-full glass-input px-4 py-2 mb-2"
              />

              {isSearching && (
                <div className="text-center py-4 text-slate-400">
                  Searching...
                </div>
              )}

              {searchResults.map((event) => (
                <button
                  key={event.id}
                  onClick={() => selectEvent(event)}
                  className="w-full p-3 text-left rounded-lg hover:bg-slate-700/50 transition-colors"
                >
                  <div className="text-sm text-slate-200">{event.name}</div>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-xs text-slate-500">
                      {SPORT_LABELS[event.sport]}
                    </span>
                    <span className="text-xs text-emerald-400 font-mono">
                      @{event.odds.toFixed(2)}
                    </span>
                  </div>
                </button>
              ))}

              <button
                onClick={() => setShowSearch(false)}
                className="w-full p-2 text-center text-slate-400 text-sm hover:text-slate-200"
              >
                Close
              </button>
            </div>
          )}
        </div>

        {/* Sport Selection */}
        <div>
          <label className="text-sm text-slate-400 mb-2 block">Sport</label>
          <div className="flex gap-2 flex-wrap">
            {(Object.keys(SPORT_LABELS) as SportType[]).map((s) => (
              <button
                key={s}
                onClick={() => setSport(s)}
                className={`px-3 py-1.5 rounded-lg text-sm transition-all ${
                  sport === s
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'bg-slate-800 text-slate-400 border border-transparent'
                }`}
              >
                {SPORT_LABELS[s]}
              </button>
            ))}
          </div>
        </div>

        {/* Odds Input */}
        <div>
          <label className="text-sm text-slate-400 mb-2 block">
            Decimal Odds
          </label>
          <input
            type="number"
            value={odds}
            onChange={(e) => setOdds(e.target.value)}
            className="w-full glass-input px-4 py-3 text-xl font-mono"
            min="1.01"
            step="0.01"
          />
        </div>

        {/* Probability Slider */}
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm text-slate-400">Your Probability</label>
            <span className="text-lg font-mono text-emerald-400">
              {probability}%
            </span>
          </div>
          <input
            type="range"
            value={probability}
            onChange={(e) => setProbability(parseInt(e.target.value))}
            min="1"
            max="99"
            className="w-full"
          />
          <div className="flex justify-between text-xs text-slate-500 mt-1">
            <span>1%</span>
            <span>50%</span>
            <span>99%</span>
          </div>
        </div>

        {/* Fun Bet Toggle */}
        <button
          onClick={() => setIsFunBet(!isFunBet)}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
            isFunBet
              ? 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          <Sparkles size={16} />
          <span className="text-sm">Fun Bet (Max 1%)</span>
          {isFunBet && <Check size={16} />}
        </button>
      </div>

      {/* Calculation Results */}
      <div className="glass-panel p-4">
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div>
            <span className="text-xs text-slate-500">Edge</span>
            <div
              className={`text-xl font-mono ${
                isPositiveEdge ? 'text-emerald-400' : 'text-red-400'
              }`}
            >
              {formatPercent(edge * 100)}
            </div>
          </div>
          <div>
            <span className="text-xs text-slate-500">Implied Prob</span>
            <div className="text-xl font-mono text-slate-200">
              {((1 / oddsNum) * 100).toFixed(1)}%
            </div>
          </div>
        </div>

        <div className="bg-slate-800/50 rounded-xl p-4 space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Suggested Stake</span>
            <span className="text-2xl font-mono font-bold text-emerald-400">
              {formatCurrency(stake)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Potential Return</span>
            <span className="text-lg font-mono text-slate-200">
              {formatCurrency(potentialWin)}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-slate-400">Profit if Win</span>
            <span className="text-lg font-mono text-emerald-400">
              +{formatCurrency(potentialWin - stake)}
            </span>
          </div>
        </div>

        {/* Edge Indicator */}
        <div
          className={`mt-4 p-3 rounded-xl flex items-center gap-3 ${
            isPositiveEdge
              ? 'bg-emerald-500/10 border border-emerald-500/20'
              : 'bg-red-500/10 border border-red-500/20'
          }`}
        >
          <Zap
            className={isPositiveEdge ? 'text-emerald-400' : 'text-red-400'}
            size={20}
          />
          <span
            className={`text-sm ${
              isPositiveEdge ? 'text-emerald-400' : 'text-red-400'
            }`}
          >
            {isPositiveEdge
              ? 'Positive EV - Value bet detected!'
              : 'Negative EV - No value in this bet'}
          </span>
        </div>
      </div>

      {/* AI Warnings */}
      {hasWarnings && (
        <div className="glass-panel p-4">
          <button
            onClick={() => setShowAiWarnings(!showAiWarnings)}
            className="w-full flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle
                className={isBlocked ? 'text-red-400' : 'text-amber-400'}
                size={20}
              />
              <span
                className={`font-medium ${
                  isBlocked ? 'text-red-400' : 'text-amber-400'
                }`}
              >
                AI Psychologist: {aiAnalysis!.warnings.length} Warning
                {aiAnalysis!.warnings.length > 1 ? 's' : ''}
              </span>
            </div>
            <ChevronDown
              className={`text-slate-400 transition-transform ${
                showAiWarnings ? 'rotate-180' : ''
              }`}
              size={20}
            />
          </button>

          {showAiWarnings && (
            <div className="mt-4 space-y-3">
              {aiAnalysis!.warnings.map((warning, idx) => (
                <div
                  key={idx}
                  className={`p-3 rounded-lg ${
                    warning.severity === 'ERROR'
                      ? 'bg-red-500/10 border border-red-500/20'
                      : 'bg-amber-500/10 border border-amber-500/20'
                  }`}
                >
                  <p
                    className={`text-sm ${
                      warning.severity === 'ERROR'
                        ? 'text-red-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {warning.message}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Place Bet Button */}
      <button
        onClick={placeBet}
        disabled={isBlocked || stake <= 0}
        className={`w-full py-4 text-lg font-semibold rounded-xl transition-all ${
          isBlocked || stake <= 0
            ? 'bg-slate-700 text-slate-500 cursor-not-allowed'
            : 'glass-button'
        }`}
      >
        {isBlocked
          ? 'Blocked by Risk Controls'
          : stake <= 0
          ? 'Enter Valid Parameters'
          : `Place Bet - ${formatCurrency(stake)}`}
      </button>

      {/* Margin Remover Modal */}
      <Modal
        isOpen={showMarginRemover}
        onClose={() => setShowMarginRemover(false)}
        title="Margin Remover"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Enter odds for all outcomes to calculate true (fair) probabilities
            without bookmaker margin.
          </p>

          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i}>
                <label className="text-xs text-slate-500">
                  Outcome {i + 1} Odds
                </label>
                <input
                  type="number"
                  value={marginOdds[i]}
                  onChange={(e) => {
                    const newOdds = [...marginOdds];
                    newOdds[i] = e.target.value;
                    setMarginOdds(newOdds);
                  }}
                  placeholder="e.g. 1.85"
                  className="w-full glass-input px-4 py-2"
                  min="1.01"
                  step="0.01"
                />
              </div>
            ))}
          </div>

          <button
            onClick={calculateMarginRemoval}
            className="w-full glass-button py-3"
          >
            Calculate Fair Odds
          </button>

          {fairOdds.length > 0 && (
            <div className="bg-slate-800/50 rounded-xl p-4">
              <h4 className="text-sm font-medium text-slate-300 mb-3">
                Fair Odds (No Margin)
              </h4>
              <div className="space-y-2">
                {fairOdds.map((fo, i) => (
                  <div key={i} className="flex justify-between">
                    <span className="text-slate-400">Outcome {i + 1}</span>
                    <span className="font-mono text-emerald-400">
                      {fo.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </Modal>

      {/* Odds Converter Modal */}
      <Modal
        isOpen={showOddsConverter}
        onClose={() => setShowOddsConverter(false)}
        title="Odds Converter"
      >
        <div className="space-y-4">
          <p className="text-sm text-slate-400">
            Convert American odds to Decimal format.
          </p>

          <div>
            <label className="text-xs text-slate-500">American Odds</label>
            <input
              type="number"
              value={americanOdds}
              onChange={(e) => setAmericanOdds(e.target.value)}
              placeholder="e.g. +150 or -110"
              className="w-full glass-input px-4 py-2"
            />
          </div>

          <button onClick={convertOdds} className="w-full glass-button py-3">
            Convert to Decimal
          </button>

          {convertedDecimal && (
            <div className="bg-slate-800/50 rounded-xl p-4 text-center">
              <span className="text-slate-400">Decimal Odds: </span>
              <span className="text-2xl font-mono text-emerald-400">
                {convertedDecimal.toFixed(2)}
              </span>
              <button
                onClick={() => {
                  setOdds(convertedDecimal.toFixed(2));
                  setShowOddsConverter(false);
                }}
                className="w-full mt-3 glass-button-secondary py-2 text-sm"
              >
                Use This Odds
              </button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

export default Calculator;
