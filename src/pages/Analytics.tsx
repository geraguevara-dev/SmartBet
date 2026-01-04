import React, { useState } from 'react';
import {
  Brain,
  BarChart3,
  TrendingUp,
  Target,
  Loader2,
  RefreshCw,
  Trophy,
  AlertCircle,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { useStore } from '../store/StoreContext';
import {
  getStatsBySport,
  getStatsByOddsRange,
  calculateWinRate,
  calculateROI,
  calculateTotalPnL,
  formatCurrency,
  formatPercent,
} from '../utils/calculations';
import { generateAnalysisReport, isGeminiAvailable } from '../services/geminiService';
import { calculateDisciplineScore } from '../services/aiPsychologist';
import { SPORT_LABELS } from '../types';

export function Analytics() {
  const { state, addToast } = useStore();
  const { bets, settings } = state;

  const [activeTab, setActiveTab] = useState<'ai' | 'sports' | 'odds'>('ai');
  const [aiReport, setAiReport] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const sportStats = getStatsBySport(bets);
  const oddsStats = getStatsByOddsRange(bets);
  const disciplineScore = calculateDisciplineScore(bets, settings);
  const settledCount = bets.filter(b => b.status !== 'PENDING').length;

  // Generate AI Report
  const handleGenerateReport = async () => {
    if (!isGeminiAvailable()) {
      addToast('error', 'AI Coach requires Gemini API key');
      return;
    }

    setIsGenerating(true);
    try {
      const report = await generateAnalysisReport(bets, settings);
      setAiReport(report);
    } catch (error) {
      addToast('error', 'Failed to generate report');
    } finally {
      setIsGenerating(false);
    }
  };

  // Sport chart data
  const sportChartData = sportStats.map((s) => ({
    name: SPORT_LABELS[s.sport],
    profit: s.profit,
    bets: s.betsCount,
  }));

  // Odds range chart data
  const oddsChartData = oddsStats.map((s) => ({
    range: s.range,
    winRate: s.winRate,
    profit: s.profit,
    bets: s.betsCount,
  }));

  return (
    <div className="pb-20 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold text-slate-100">Analytics</h1>
        <div className="flex items-center gap-2 px-3 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
          <Trophy className="text-emerald-400" size={16} />
          <span className="text-sm text-emerald-400 font-medium">
            {disciplineScore}% Discipline
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setActiveTab('ai')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'ai'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          <Brain size={18} />
          AI Coach
        </button>
        <button
          onClick={() => setActiveTab('sports')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'sports'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          <BarChart3 size={18} />
          By Sport
        </button>
        <button
          onClick={() => setActiveTab('odds')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl whitespace-nowrap transition-all ${
            activeTab === 'odds'
              ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
              : 'bg-slate-800 text-slate-400'
          }`}
        >
          <Target size={18} />
          By Odds
        </button>
      </div>

      {/* AI Coach Tab */}
      {activeTab === 'ai' && (
        <div className="space-y-4 animate-fade-in">
          {/* AI Status Card */}
          <div className="glass-panel p-4">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <Brain className="text-emerald-400" size={24} />
              </div>
              <div>
                <h3 className="font-semibold text-slate-100">AI Coach</h3>
                <p className="text-sm text-slate-400">
                  Powered by Google Gemini
                </p>
              </div>
            </div>

            {!isGeminiAvailable() ? (
              <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                <div className="flex items-center gap-2 text-amber-400 mb-2">
                  <AlertCircle size={18} />
                  <span className="font-medium">API Key Required</span>
                </div>
                <p className="text-sm text-slate-400">
                  Set VITE_GEMINI_API_KEY in your environment variables to enable AI analysis.
                </p>
              </div>
            ) : settledCount < 5 ? (
              <div className="bg-slate-800/50 rounded-xl p-4 text-center">
                <p className="text-slate-400 text-sm">
                  Place at least 5 settled bets to unlock AI analysis
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  {settledCount}/5 bets completed
                </p>
              </div>
            ) : (
              <button
                onClick={handleGenerateReport}
                disabled={isGenerating}
                className="w-full glass-button py-3 flex items-center justify-center gap-2"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="animate-spin" size={18} />
                    Analyzing your betting history...
                  </>
                ) : (
                  <>
                    <RefreshCw size={18} />
                    Generate AI Analysis
                  </>
                )}
              </button>
            )}
          </div>

          {/* AI Report */}
          {aiReport && (
            <div className="glass-panel p-4 animate-fade-in">
              <h3 className="font-semibold text-slate-100 mb-4">
                Analysis Report
              </h3>
              <div className="prose prose-invert prose-sm max-w-none">
                <div className="whitespace-pre-wrap text-sm text-slate-300 leading-relaxed">
                  {aiReport}
                </div>
              </div>
            </div>
          )}

          {/* Quick Stats */}
          <div className="grid grid-cols-2 gap-3">
            <div className="glass-card p-4 text-center">
              <p className="text-xs text-slate-500 mb-1">Overall Win Rate</p>
              <p className="text-2xl font-bold text-slate-100">
                {calculateWinRate(bets).toFixed(1)}%
              </p>
            </div>
            <div className="glass-card p-4 text-center">
              <p className="text-xs text-slate-500 mb-1">Overall ROI</p>
              <p
                className={`text-2xl font-bold ${
                  calculateROI(bets) >= 0 ? 'text-emerald-400' : 'text-red-400'
                }`}
              >
                {formatPercent(calculateROI(bets))}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sports Tab */}
      {activeTab === 'sports' && (
        <div className="space-y-4 animate-fade-in">
          {/* Sports Chart */}
          <div className="glass-panel p-4">
            <h3 className="font-medium text-slate-300 mb-4">Profit by Sport</h3>
            {sportChartData.length > 0 ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={sportChartData} layout="vertical">
                    <XAxis
                      type="number"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(v) => `$${v}`}
                    />
                    <YAxis
                      type="category"
                      dataKey="name"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 12 }}
                      width={80}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: '1px solid rgba(71, 85, 105, 0.5)',
                        borderRadius: '8px',
                      }}
                      formatter={(value) => [
                        `$${Number(value).toFixed(2)}`,
                        'Profit',
                      ]}
                    />
                    <Bar dataKey="profit" radius={[0, 4, 4, 0]}>
                      {sportChartData.map((entry, index) => (
                        <Cell
                          key={index}
                          fill={entry.profit >= 0 ? '#10b981' : '#ef4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                No sport data yet
              </div>
            )}
          </div>

          {/* Sports Table */}
          <div className="glass-panel p-4">
            <h3 className="font-medium text-slate-300 mb-4">Sport Breakdown</h3>
            <div className="space-y-2">
              {sportStats.map((stat) => (
                <div
                  key={stat.sport}
                  className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl"
                >
                  <div>
                    <p className="text-sm text-slate-200">
                      {SPORT_LABELS[stat.sport]}
                    </p>
                    <p className="text-xs text-slate-500">
                      {stat.betsCount} bets • {stat.wonCount} won
                    </p>
                  </div>
                  <div className="text-right">
                    <p
                      className={`text-sm font-mono ${
                        stat.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                      }`}
                    >
                      {formatCurrency(stat.profit)}
                    </p>
                    <p className="text-xs text-slate-500">
                      ROI: {formatPercent(stat.roi)}
                    </p>
                  </div>
                </div>
              ))}
              {sportStats.length === 0 && (
                <p className="text-center text-slate-500 py-4">
                  No settled bets yet
                </p>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Odds Range Tab */}
      {activeTab === 'odds' && (
        <div className="space-y-4 animate-fade-in">
          {/* Odds Chart */}
          <div className="glass-panel p-4">
            <h3 className="font-medium text-slate-300 mb-4">
              Win Rate by Odds Range
            </h3>
            {oddsChartData.some((d) => d.bets > 0) ? (
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={oddsChartData}>
                    <XAxis
                      dataKey="range"
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#94a3b8', fontSize: 10 }}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      tickFormatter={(v) => `${v}%`}
                      domain={[0, 100]}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: 'rgba(15, 23, 42, 0.9)',
                        border: '1px solid rgba(71, 85, 105, 0.5)',
                        borderRadius: '8px',
                      }}
                      formatter={(value, name) => [
                        name === 'winRate' ? `${Number(value)}%` : `$${Number(value).toFixed(2)}`,
                        name === 'winRate' ? 'Win Rate' : 'Profit',
                      ]}
                    />
                    <Bar dataKey="winRate" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <div className="text-center py-8 text-slate-500">
                No odds data yet
              </div>
            )}
          </div>

          {/* Odds Table */}
          <div className="glass-panel p-4">
            <h3 className="font-medium text-slate-300 mb-4">Odds Breakdown</h3>
            <div className="space-y-2">
              {oddsStats
                .filter((s) => s.betsCount > 0)
                .map((stat) => (
                  <div
                    key={stat.range}
                    className="flex items-center justify-between p-3 bg-slate-800/30 rounded-xl"
                  >
                    <div>
                      <p className="text-sm text-slate-200 font-mono">
                        {stat.range}
                      </p>
                      <p className="text-xs text-slate-500">
                        {stat.betsCount} bets
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-emerald-400">
                        {stat.winRate.toFixed(1)}% W/R
                      </p>
                      <p
                        className={`text-xs font-mono ${
                          stat.profit >= 0 ? 'text-emerald-400' : 'text-red-400'
                        }`}
                      >
                        {formatCurrency(stat.profit)}
                      </p>
                    </div>
                  </div>
                ))}
              {oddsStats.filter((s) => s.betsCount > 0).length === 0 && (
                <p className="text-center text-slate-500 py-4">
                  No settled bets yet
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Analytics;
