import React, { useState } from 'react';
import {
  User,
  Wallet,
  Target,
  Shield,
  ChevronRight,
  ChevronLeft,
  Zap,
} from 'lucide-react';
import { useStore } from '../store/StoreContext';
import {
  StrategyType,
  STRATEGY_LABELS,
  DEFAULT_STRATEGY,
  DEFAULT_RISK,
} from '../types';

interface OnboardingData {
  name: string;
  bankroll: number;
  strategyType: StrategyType;
  kellyFraction: number;
  flatAmount: number;
  fixedPercent: number;
  dailyStopLoss: number;
}

const steps = [
  { id: 1, title: 'Profile', icon: User },
  { id: 2, title: 'Bankroll', icon: Wallet },
  { id: 3, title: 'Strategy', icon: Target },
  { id: 4, title: 'Risk', icon: Shield },
];

export function Onboarding() {
  const { dispatch, addToast } = useStore();
  const [currentStep, setCurrentStep] = useState(1);
  const [data, setData] = useState<OnboardingData>({
    name: '',
    bankroll: 1000,
    strategyType: 'KELLY',
    kellyFraction: DEFAULT_STRATEGY.kellyFraction,
    flatAmount: DEFAULT_STRATEGY.flatAmount,
    fixedPercent: DEFAULT_STRATEGY.fixedPercent,
    dailyStopLoss: DEFAULT_RISK.dailyStopLoss,
  });

  const updateData = (updates: Partial<OnboardingData>) => {
    setData(prev => ({ ...prev, ...updates }));
  };

  const nextStep = () => {
    if (currentStep === 1 && !data.name.trim()) {
      addToast('error', 'Please enter your name');
      return;
    }
    if (currentStep === 2 && data.bankroll <= 0) {
      addToast('error', 'Please enter a valid bankroll amount');
      return;
    }
    setCurrentStep(prev => Math.min(prev + 1, 4));
  };

  const prevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const completeOnboarding = () => {
    dispatch({
      type: 'COMPLETE_ONBOARDING',
      payload: {
        profile: {
          name: data.name.trim(),
          createdAt: new Date().toISOString(),
        },
        strategy: {
          type: data.strategyType,
          kellyFraction: data.kellyFraction,
          flatAmount: data.flatAmount,
          fixedPercent: data.fixedPercent,
        },
        risk: {
          dailyStopLoss: data.dailyStopLoss,
          maxBetCap: 5,
          funBetMaxPercent: 1,
        },
        bankroll: {
          startingBankroll: data.bankroll,
          currentBankroll: data.bankroll,
          totalDeposits: 0,
          totalWithdrawals: 0,
        },
        onboardingCompleted: true,
        isLocked: false,
      },
    });
    addToast('success', 'Welcome to SmartBet!');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      {/* Header */}
      <div className="p-6 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-emerald-500/10 border border-emerald-500/20 mb-4">
          <Zap className="text-emerald-400" size={18} />
          <span className="text-emerald-400 font-medium text-sm">SmartBet AI</span>
        </div>
        <h1 className="text-2xl font-bold text-slate-100 mb-2">
          Pro Terminal Setup
        </h1>
        <p className="text-slate-400 text-sm">
          Configure your betting terminal in a few steps
        </p>
      </div>

      {/* Progress Steps */}
      <div className="px-6 mb-8">
        <div className="flex justify-between relative">
          <div className="absolute top-5 left-0 right-0 h-0.5 bg-slate-700" />
          {steps.map((step, index) => {
            const Icon = step.icon;
            const isActive = currentStep === step.id;
            const isCompleted = currentStep > step.id;
            return (
              <div
                key={step.id}
                className="relative flex flex-col items-center z-10"
              >
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-all ${
                    isActive
                      ? 'bg-emerald-500 text-white'
                      : isCompleted
                      ? 'bg-emerald-500/30 text-emerald-400'
                      : 'bg-slate-800 text-slate-500'
                  }`}
                >
                  <Icon size={20} />
                </div>
                <span
                  className={`text-xs mt-2 ${
                    isActive ? 'text-emerald-400' : 'text-slate-500'
                  }`}
                >
                  {step.title}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 px-6 pb-32">
        <div className="glass-panel p-6 animate-fade-in">
          {/* Step 1: Profile */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-100 mb-2">
                  What should we call you?
                </h2>
                <p className="text-slate-400 text-sm">
                  Enter your name or nickname for personalized experience
                </p>
              </div>
              <input
                type="text"
                value={data.name}
                onChange={(e) => updateData({ name: e.target.value })}
                placeholder="Enter your name"
                className="w-full glass-input px-4 py-4 text-lg"
                autoFocus
              />
            </div>
          )}

          {/* Step 2: Bankroll */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-100 mb-2">
                  Set Your Starting Bankroll
                </h2>
                <p className="text-slate-400 text-sm">
                  This is the capital you're allocating for betting
                </p>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 text-lg">
                  $
                </span>
                <input
                  type="number"
                  value={data.bankroll}
                  onChange={(e) => updateData({ bankroll: parseFloat(e.target.value) || 0 })}
                  className="w-full glass-input pl-8 pr-4 py-4 text-2xl font-mono"
                  min="0"
                  step="100"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {[500, 1000, 2500, 5000, 10000].map((amount) => (
                  <button
                    key={amount}
                    onClick={() => updateData({ bankroll: amount })}
                    className={`px-4 py-2 rounded-lg text-sm transition-all ${
                      data.bankroll === amount
                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                        : 'bg-slate-800 text-slate-400 border border-slate-700'
                    }`}
                  >
                    ${amount.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 3: Strategy */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-100 mb-2">
                  Choose Your Strategy
                </h2>
                <p className="text-slate-400 text-sm">
                  Select how stake sizes will be calculated
                </p>
              </div>

              <div className="space-y-3">
                {(Object.keys(STRATEGY_LABELS) as StrategyType[]).map((strategy) => (
                  <button
                    key={strategy}
                    onClick={() => updateData({ strategyType: strategy })}
                    className={`w-full p-4 rounded-xl text-left transition-all ${
                      data.strategyType === strategy
                        ? 'bg-emerald-500/20 border-2 border-emerald-500/50'
                        : 'bg-slate-800/50 border-2 border-transparent'
                    }`}
                  >
                    <span className="font-medium text-slate-100">
                      {STRATEGY_LABELS[strategy]}
                    </span>
                    <p className="text-xs text-slate-400 mt-1">
                      {strategy === 'KELLY' &&
                        'Optimal mathematical sizing based on edge and odds'}
                      {strategy === 'FLAT' && 'Fixed amount for every bet'}
                      {strategy === 'FIXED_PERCENT' &&
                        'Percentage of current bankroll'}
                    </p>
                  </button>
                ))}
              </div>

              {/* Strategy-specific settings */}
              {data.strategyType === 'KELLY' && (
                <div className="space-y-2">
                  <label className="text-sm text-slate-400">
                    Kelly Fraction: {(data.kellyFraction * 100).toFixed(0)}%
                  </label>
                  <input
                    type="range"
                    value={data.kellyFraction * 100}
                    onChange={(e) =>
                      updateData({ kellyFraction: parseInt(e.target.value) / 100 })
                    }
                    min="10"
                    max="100"
                    step="5"
                    className="w-full"
                  />
                  <p className="text-xs text-slate-500">
                    25% (Quarter Kelly) recommended for beginners
                  </p>
                </div>
              )}

              {data.strategyType === 'FLAT' && (
                <div className="space-y-2">
                  <label className="text-sm text-slate-400">
                    Bet Amount: ${data.flatAmount}
                  </label>
                  <input
                    type="number"
                    value={data.flatAmount}
                    onChange={(e) =>
                      updateData({ flatAmount: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full glass-input px-4 py-3"
                    min="1"
                  />
                </div>
              )}

              {data.strategyType === 'FIXED_PERCENT' && (
                <div className="space-y-2">
                  <label className="text-sm text-slate-400">
                    Bet Percentage: {data.fixedPercent}%
                  </label>
                  <input
                    type="range"
                    value={data.fixedPercent}
                    onChange={(e) =>
                      updateData({ fixedPercent: parseInt(e.target.value) })
                    }
                    min="1"
                    max="10"
                    step="0.5"
                    className="w-full"
                  />
                </div>
              )}
            </div>
          )}

          {/* Step 4: Risk */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-xl font-semibold text-slate-100 mb-2">
                  Risk Management
                </h2>
                <p className="text-slate-400 text-sm">
                  Set your daily stop-loss limit to protect your bankroll
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-slate-400 mb-2 block">
                    Daily Stop Loss: {data.dailyStopLoss}% of bankroll
                  </label>
                  <input
                    type="range"
                    value={data.dailyStopLoss}
                    onChange={(e) =>
                      updateData({ dailyStopLoss: parseInt(e.target.value) })
                    }
                    min="5"
                    max="25"
                    step="1"
                    className="w-full"
                  />
                  <div className="flex justify-between text-xs text-slate-500 mt-1">
                    <span>Conservative (5%)</span>
                    <span>Aggressive (25%)</span>
                  </div>
                </div>

                <div className="bg-amber-500/10 border border-amber-500/20 rounded-xl p-4">
                  <p className="text-sm text-amber-400">
                    <strong>Note:</strong> When you lose {data.dailyStopLoss}% (
                    ${((data.bankroll * data.dailyStopLoss) / 100).toFixed(2)}) in
                    a single day, betting will be locked for 24 hours to prevent
                    tilt.
                  </p>
                </div>
              </div>

              {/* Summary */}
              <div className="bg-slate-800/50 rounded-xl p-4 space-y-2">
                <h3 className="text-sm font-medium text-slate-300 mb-3">
                  Setup Summary
                </h3>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Name</span>
                  <span className="text-slate-200">{data.name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Starting Bankroll</span>
                  <span className="text-emerald-400 font-mono">
                    ${data.bankroll.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Strategy</span>
                  <span className="text-slate-200">
                    {STRATEGY_LABELS[data.strategyType]}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-400">Daily Stop Loss</span>
                  <span className="text-red-400">{data.dailyStopLoss}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Footer Actions */}
      <div className="fixed bottom-0 left-0 right-0 p-4 bg-slate-950/90 backdrop-blur-lg border-t border-slate-800">
        <div className="flex gap-3 max-w-lg mx-auto">
          {currentStep > 1 && (
            <button
              onClick={prevStep}
              className="glass-button-secondary px-6 py-3 flex items-center gap-2"
            >
              <ChevronLeft size={18} />
              Back
            </button>
          )}
          <button
            onClick={currentStep === 4 ? completeOnboarding : nextStep}
            className="flex-1 glass-button py-3 flex items-center justify-center gap-2"
          >
            {currentStep === 4 ? (
              <>
                Start Trading
                <Zap size={18} />
              </>
            ) : (
              <>
                Continue
                <ChevronRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

export default Onboarding;
