// Core betting types for SmartBet AI Platform

export type BetStatus = 'PENDING' | 'WON' | 'LOST' | 'VOID';

export type StrategyType = 'KELLY' | 'FLAT' | 'FIXED_PERCENT';

export type SportType =
  | 'FOOTBALL'
  | 'BASKETBALL'
  | 'TENNIS'
  | 'HOCKEY'
  | 'MMA'
  | 'ESPORTS'
  | 'OTHER';

export interface Bet {
  id: string;
  eventName: string;
  sport: SportType;
  odds: number;
  probability: number;
  edge: number;
  stake: number;
  potentialWin: number;
  status: BetStatus;
  createdAt: string;
  settledAt?: string;
  closingOdds?: number;
  clv?: number;
  returnAmount?: number;
  notes?: string;
  isFunBet?: boolean;
}

export interface UserProfile {
  name: string;
  createdAt: string;
  pin?: string;
}

export interface StrategySettings {
  type: StrategyType;
  kellyFraction: number; // For Kelly, e.g., 0.25 = quarter Kelly
  flatAmount: number; // For Flat betting
  fixedPercent: number; // For Fixed Percentage
}

export interface RiskSettings {
  dailyStopLoss: number; // Percentage of bankroll
  maxBetCap: number; // Maximum bet as percentage of bankroll
  funBetMaxPercent: number; // Maximum for fun bets (default 1%)
}

export interface BankrollData {
  startingBankroll: number;
  currentBankroll: number;
  totalDeposits: number;
  totalWithdrawals: number;
}

export interface AppSettings {
  profile: UserProfile;
  strategy: StrategySettings;
  risk: RiskSettings;
  bankroll: BankrollData;
  onboardingCompleted: boolean;
  isLocked: boolean;
  lockUntil?: string;
}

export interface DailyStats {
  date: string;
  betsCount: number;
  wonCount: number;
  lostCount: number;
  voidCount: number;
  totalStake: number;
  profit: number;
}

export interface PnLDataPoint {
  date: string;
  value: number;
  cumulative: number;
}

export interface SportStats {
  sport: SportType;
  betsCount: number;
  wonCount: number;
  profit: number;
  roi: number;
}

export interface OddsRangeStats {
  range: string;
  betsCount: number;
  winRate: number;
  profit: number;
}

export interface AIWarning {
  type: 'STOP_LOSS' | 'CHASE_LOSS' | 'COLD_STREAK' | 'FUN_BET_LIMIT';
  message: string;
  severity: 'ERROR' | 'WARNING';
  canProceed: boolean;
}

export interface MockEvent {
  id: string;
  name: string;
  sport: SportType;
  odds: number;
  startTime: string;
}

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  duration?: number;
}

export type TabType = 'dashboard' | 'calculator' | 'ledger' | 'analytics' | 'settings';

export interface AppState {
  settings: AppSettings;
  bets: Bet[];
  toasts: Toast[];
  activeTab: TabType;
  isAuthenticated: boolean;
  isLoading: boolean;
}

// Action types for reducer
export type AppAction =
  | { type: 'SET_SETTINGS'; payload: Partial<AppSettings> }
  | { type: 'ADD_BET'; payload: Bet }
  | { type: 'UPDATE_BET'; payload: { id: string; updates: Partial<Bet> } }
  | { type: 'DELETE_BET'; payload: string }
  | { type: 'SET_BETS'; payload: Bet[] }
  | { type: 'ADD_TOAST'; payload: Toast }
  | { type: 'REMOVE_TOAST'; payload: string }
  | { type: 'SET_TAB'; payload: TabType }
  | { type: 'SET_AUTHENTICATED'; payload: boolean }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'COMPLETE_ONBOARDING'; payload: AppSettings }
  | { type: 'RESET_APP' }
  | { type: 'IMPORT_DATA'; payload: { settings: AppSettings; bets: Bet[] } };

// Default values
export const DEFAULT_STRATEGY: StrategySettings = {
  type: 'KELLY',
  kellyFraction: 0.25,
  flatAmount: 100,
  fixedPercent: 2,
};

export const DEFAULT_RISK: RiskSettings = {
  dailyStopLoss: 10,
  maxBetCap: 5,
  funBetMaxPercent: 1,
};

export const DEFAULT_SETTINGS: AppSettings = {
  profile: {
    name: '',
    createdAt: new Date().toISOString(),
  },
  strategy: DEFAULT_STRATEGY,
  risk: DEFAULT_RISK,
  bankroll: {
    startingBankroll: 0,
    currentBankroll: 0,
    totalDeposits: 0,
    totalWithdrawals: 0,
  },
  onboardingCompleted: false,
  isLocked: false,
};

export const SPORT_LABELS: Record<SportType, string> = {
  FOOTBALL: 'Football',
  BASKETBALL: 'Basketball',
  TENNIS: 'Tennis',
  HOCKEY: 'Hockey',
  MMA: 'MMA/UFC',
  ESPORTS: 'Esports',
  OTHER: 'Other',
};

export const STRATEGY_LABELS: Record<StrategyType, string> = {
  KELLY: 'Kelly Criterion',
  FLAT: 'Flat Betting',
  FIXED_PERCENT: 'Fixed Percentage',
};

export const STATUS_LABELS: Record<BetStatus, string> = {
  PENDING: 'In Play',
  WON: 'Won',
  LOST: 'Lost',
  VOID: 'Void',
};
