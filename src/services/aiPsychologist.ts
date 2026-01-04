import { Bet, AIWarning, RiskSettings, AppSettings } from '../types';
import {
  isDailyStopLossHit,
  isOnColdStreak,
  getLastBets,
  calculateBetProfit,
} from '../utils/calculations';

export interface AIAnalysis {
  warnings: AIWarning[];
  canPlaceBet: boolean;
  suggestedAction: string;
}

// Check for chase loss pattern (betting more after a loss)
function checkChaseLoss(bets: Bet[], newStake: number): AIWarning | null {
  const lastBet = getLastBets(bets.filter(b => b.status !== 'PENDING'), 1)[0];

  if (lastBet && lastBet.status === 'LOST') {
    const chaseThreshold = lastBet.stake * 1.5;
    if (newStake > chaseThreshold) {
      return {
        type: 'CHASE_LOSS',
        message: `Tilt detected: Your stake (${newStake.toFixed(2)}) is significantly higher than your last bet (${lastBet.stake.toFixed(2)}) which you lost. Consider maintaining consistent bet sizing.`,
        severity: 'WARNING',
        canProceed: true,
      };
    }
  }

  return null;
}

// Check for cold streak
function checkColdStreak(bets: Bet[]): AIWarning | null {
  if (isOnColdStreak(bets, 3)) {
    return {
      type: 'COLD_STREAK',
      message: 'Cold streak detected: Your last 3 bets were losses. Consider taking a break or reducing stake sizes.',
      severity: 'WARNING',
      canProceed: true,
    };
  }
  return null;
}

// Check daily stop loss
function checkDailyStopLoss(
  bets: Bet[],
  settings: AppSettings
): AIWarning | null {
  const bankroll = settings.bankroll.currentBankroll;
  const stopLossPercent = settings.risk.dailyStopLoss;

  if (isDailyStopLossHit(bets, stopLossPercent, bankroll)) {
    return {
      type: 'STOP_LOSS',
      message: `Daily stop-loss limit (${stopLossPercent}%) has been reached. Betting is locked for today to protect your bankroll.`,
      severity: 'ERROR',
      canProceed: false,
    };
  }

  return null;
}

// Check fun bet limit
function checkFunBetLimit(
  stake: number,
  bankroll: number,
  risk: RiskSettings,
  isFunBet: boolean
): AIWarning | null {
  if (isFunBet) {
    const maxFunBet = bankroll * (risk.funBetMaxPercent / 100);
    if (stake > maxFunBet) {
      return {
        type: 'FUN_BET_LIMIT',
        message: `Fun bets are limited to ${risk.funBetMaxPercent}% of bankroll (${maxFunBet.toFixed(2)}). Please reduce your stake.`,
        severity: 'ERROR',
        canProceed: false,
      };
    }
  }
  return null;
}

// Main analysis function
export function analyzeBet(
  bets: Bet[],
  settings: AppSettings,
  stake: number,
  isFunBet: boolean = false
): AIAnalysis {
  const warnings: AIWarning[] = [];
  let canPlaceBet = true;
  let suggestedAction = 'Proceed with bet';

  // Check all conditions
  const stopLossWarning = checkDailyStopLoss(bets, settings);
  if (stopLossWarning) {
    warnings.push(stopLossWarning);
    if (!stopLossWarning.canProceed) canPlaceBet = false;
  }

  const funBetWarning = checkFunBetLimit(
    stake,
    settings.bankroll.currentBankroll,
    settings.risk,
    isFunBet
  );
  if (funBetWarning) {
    warnings.push(funBetWarning);
    if (!funBetWarning.canProceed) canPlaceBet = false;
  }

  const chaseLossWarning = checkChaseLoss(bets, stake);
  if (chaseLossWarning) {
    warnings.push(chaseLossWarning);
  }

  const coldStreakWarning = checkColdStreak(bets);
  if (coldStreakWarning) {
    warnings.push(coldStreakWarning);
  }

  // Determine suggested action
  if (!canPlaceBet) {
    suggestedAction = 'Bet blocked - resolve issues before proceeding';
  } else if (warnings.length > 0) {
    suggestedAction = 'Review warnings carefully before proceeding';
  }

  return {
    warnings,
    canPlaceBet,
    suggestedAction,
  };
}

// Get account lock status
export function getAccountLockStatus(settings: AppSettings): {
  isLocked: boolean;
  unlockTime: Date | null;
  reason: string | null;
} {
  if (!settings.isLocked) {
    return { isLocked: false, unlockTime: null, reason: null };
  }

  if (settings.lockUntil) {
    const unlockTime = new Date(settings.lockUntil);
    if (unlockTime > new Date()) {
      return {
        isLocked: true,
        unlockTime,
        reason: 'Daily stop-loss limit reached',
      };
    }
  }

  return { isLocked: false, unlockTime: null, reason: null };
}

// Calculate discipline score (0-100)
export function calculateDisciplineScore(bets: Bet[], settings: AppSettings): number {
  if (bets.length < 5) return 100; // Not enough data

  let score = 100;
  const recentBets = getLastBets(bets, 20);

  // Penalty for chasing losses
  let chaseLossCount = 0;
  for (let i = 1; i < recentBets.length; i++) {
    const prev = recentBets[i];
    const curr = recentBets[i - 1];
    if (prev.status === 'LOST' && curr.stake > prev.stake * 1.3) {
      chaseLossCount++;
    }
  }
  score -= chaseLossCount * 5;

  // Penalty for betting over max cap
  const maxCap = settings.bankroll.currentBankroll * (settings.risk.maxBetCap / 100);
  const overCapCount = recentBets.filter(b => b.stake > maxCap).length;
  score -= overCapCount * 3;

  // Bonus for positive CLV
  const clvBets = recentBets.filter(b => b.clv !== undefined);
  if (clvBets.length > 0) {
    const avgCLV = clvBets.reduce((sum, b) => sum + (b.clv || 0), 0) / clvBets.length;
    if (avgCLV > 0) score += Math.min(10, avgCLV);
  }

  return Math.max(0, Math.min(100, Math.round(score)));
}
