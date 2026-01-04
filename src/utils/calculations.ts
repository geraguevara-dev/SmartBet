import { Bet, StrategySettings, RiskSettings, BankrollData, PnLDataPoint, SportStats, OddsRangeStats, DailyStats, SportType } from '../types';

// Calculate Edge (Expected Value)
export function calculateEdge(probability: number, odds: number): number {
  return (probability / 100) * odds - 1;
}

// Calculate stake based on strategy
export function calculateStake(
  strategy: StrategySettings,
  risk: RiskSettings,
  bankroll: number,
  probability: number,
  odds: number,
  isFunBet: boolean = false
): number {
  const edge = calculateEdge(probability, odds);
  let stake = 0;

  switch (strategy.type) {
    case 'KELLY':
      // Kelly Formula: stake = bankroll * (edge / (odds - 1)) * fraction
      if (edge > 0) {
        const kellyPercent = (edge / (odds - 1)) * strategy.kellyFraction;
        stake = bankroll * Math.max(0, kellyPercent);
      }
      break;

    case 'FLAT':
      stake = strategy.flatAmount;
      break;

    case 'FIXED_PERCENT':
      stake = bankroll * (strategy.fixedPercent / 100);
      break;
  }

  // Apply max cap
  const maxCap = bankroll * (risk.maxBetCap / 100);
  stake = Math.min(stake, maxCap);

  // Apply fun bet limit
  if (isFunBet) {
    const funBetMax = bankroll * (risk.funBetMaxPercent / 100);
    stake = Math.min(stake, funBetMax);
  }

  // Round to 2 decimal places
  return Math.round(stake * 100) / 100;
}

// Calculate potential win
export function calculatePotentialWin(stake: number, odds: number): number {
  return Math.round(stake * odds * 100) / 100;
}

// Calculate CLV (Closing Line Value)
export function calculateCLV(takenOdds: number, closingOdds: number): number {
  return Math.round(((takenOdds / closingOdds) - 1) * 10000) / 100; // Returns percentage
}

// Calculate profit from a bet
export function calculateBetProfit(bet: Bet): number {
  switch (bet.status) {
    case 'WON':
      return bet.returnAmount !== undefined
        ? bet.returnAmount - bet.stake
        : bet.potentialWin - bet.stake;
    case 'LOST':
      return -bet.stake;
    case 'VOID':
      return 0;
    case 'PENDING':
      return 0;
  }
}

// Calculate current bankroll
export function calculateCurrentBankroll(
  startingBankroll: number,
  bets: Bet[],
  deposits: number = 0,
  withdrawals: number = 0
): number {
  const settledBets = bets.filter(b => b.status !== 'PENDING');
  const profit = settledBets.reduce((sum, bet) => sum + calculateBetProfit(bet), 0);
  return startingBankroll + deposits - withdrawals + profit;
}

// Calculate active risk (sum of pending bets)
export function calculateActiveRisk(bets: Bet[]): number {
  return bets
    .filter(b => b.status === 'PENDING')
    .reduce((sum, bet) => sum + bet.stake, 0);
}

// Calculate win rate
export function calculateWinRate(bets: Bet[]): number {
  const settledBets = bets.filter(b => b.status === 'WON' || b.status === 'LOST');
  if (settledBets.length === 0) return 0;
  const wins = settledBets.filter(b => b.status === 'WON').length;
  return Math.round((wins / settledBets.length) * 10000) / 100;
}

// Calculate ROI
export function calculateROI(bets: Bet[]): number {
  const settledBets = bets.filter(b => b.status !== 'PENDING');
  if (settledBets.length === 0) return 0;

  const totalStake = settledBets.reduce((sum, bet) => sum + bet.stake, 0);
  const profit = settledBets.reduce((sum, bet) => sum + calculateBetProfit(bet), 0);

  if (totalStake === 0) return 0;
  return Math.round((profit / totalStake) * 10000) / 100;
}

// Calculate total profit/loss
export function calculateTotalPnL(bets: Bet[]): number {
  return bets
    .filter(b => b.status !== 'PENDING')
    .reduce((sum, bet) => sum + calculateBetProfit(bet), 0);
}

// Get PnL data points for chart
export function getPnLDataPoints(bets: Bet[], startingBankroll: number): PnLDataPoint[] {
  const settledBets = bets
    .filter(b => b.settledAt && b.status !== 'PENDING')
    .sort((a, b) => new Date(a.settledAt!).getTime() - new Date(b.settledAt!).getTime());

  if (settledBets.length === 0) {
    return [{ date: new Date().toISOString().split('T')[0], value: 0, cumulative: startingBankroll }];
  }

  let cumulative = startingBankroll;
  const dataPoints: PnLDataPoint[] = [];

  settledBets.forEach(bet => {
    const profit = calculateBetProfit(bet);
    cumulative += profit;
    dataPoints.push({
      date: bet.settledAt!.split('T')[0],
      value: profit,
      cumulative: Math.round(cumulative * 100) / 100,
    });
  });

  return dataPoints;
}

// Get stats by sport
export function getStatsBySport(bets: Bet[]): SportStats[] {
  const sportMap = new Map<SportType, { bets: Bet[]; won: number; profit: number }>();

  bets.filter(b => b.status !== 'PENDING').forEach(bet => {
    const current = sportMap.get(bet.sport) || { bets: [], won: 0, profit: 0 };
    current.bets.push(bet);
    if (bet.status === 'WON') current.won++;
    current.profit += calculateBetProfit(bet);
    sportMap.set(bet.sport, current);
  });

  return Array.from(sportMap.entries()).map(([sport, data]) => ({
    sport,
    betsCount: data.bets.length,
    wonCount: data.won,
    profit: Math.round(data.profit * 100) / 100,
    roi: calculateROI(data.bets),
  }));
}

// Get stats by odds range
export function getStatsByOddsRange(bets: Bet[]): OddsRangeStats[] {
  const ranges = [
    { min: 1.0, max: 1.5, label: '1.00-1.50' },
    { min: 1.5, max: 2.0, label: '1.50-2.00' },
    { min: 2.0, max: 3.0, label: '2.00-3.00' },
    { min: 3.0, max: 5.0, label: '3.00-5.00' },
    { min: 5.0, max: Infinity, label: '5.00+' },
  ];

  return ranges.map(range => {
    const rangeBets = bets.filter(
      b => b.status !== 'PENDING' && b.odds >= range.min && b.odds < range.max
    );

    const wonBets = rangeBets.filter(b => b.status === 'WON');
    const winRate = rangeBets.length > 0
      ? Math.round((wonBets.length / rangeBets.length) * 10000) / 100
      : 0;
    const profit = rangeBets.reduce((sum, bet) => sum + calculateBetProfit(bet), 0);

    return {
      range: range.label,
      betsCount: rangeBets.length,
      winRate,
      profit: Math.round(profit * 100) / 100,
    };
  });
}

// Get daily stats
export function getDailyStats(bets: Bet[], date: string): DailyStats {
  const dayBets = bets.filter(b => {
    const betDate = b.settledAt?.split('T')[0] || b.createdAt.split('T')[0];
    return betDate === date;
  });

  const settledBets = dayBets.filter(b => b.status !== 'PENDING');

  return {
    date,
    betsCount: dayBets.length,
    wonCount: settledBets.filter(b => b.status === 'WON').length,
    lostCount: settledBets.filter(b => b.status === 'LOST').length,
    voidCount: settledBets.filter(b => b.status === 'VOID').length,
    totalStake: dayBets.reduce((sum, b) => sum + b.stake, 0),
    profit: settledBets.reduce((sum, b) => sum + calculateBetProfit(b), 0),
  };
}

// Check if daily stop loss is hit
export function isDailyStopLossHit(
  bets: Bet[],
  stopLossPercent: number,
  bankroll: number
): boolean {
  const today = new Date().toISOString().split('T')[0];
  const todayStats = getDailyStats(bets, today);
  const stopLossAmount = bankroll * (stopLossPercent / 100);
  return todayStats.profit < -stopLossAmount;
}

// Get last N bets
export function getLastBets(bets: Bet[], n: number): Bet[] {
  return [...bets]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, n);
}

// Check for cold streak (last N bets lost)
export function isOnColdStreak(bets: Bet[], streakLength: number = 3): boolean {
  const recentSettled = bets
    .filter(b => b.status !== 'PENDING')
    .sort((a, b) => new Date(b.settledAt || b.createdAt).getTime() - new Date(a.settledAt || a.createdAt).getTime())
    .slice(0, streakLength);

  return recentSettled.length >= streakLength &&
    recentSettled.every(b => b.status === 'LOST');
}

// Convert American odds to Decimal
export function americanToDecimal(american: number): number {
  if (american > 0) {
    return (american / 100) + 1;
  } else {
    return (100 / Math.abs(american)) + 1;
  }
}

// Convert Decimal odds to American
export function decimalToAmerican(decimal: number): number {
  if (decimal >= 2) {
    return Math.round((decimal - 1) * 100);
  } else {
    return Math.round(-100 / (decimal - 1));
  }
}

// Remove bookmaker margin from odds
export function removeMargin(odds: number[]): number[] {
  const impliedProbs = odds.map(o => 1 / o);
  const totalProb = impliedProbs.reduce((sum, p) => sum + p, 0);
  const margin = totalProb - 1;

  return impliedProbs.map(prob => {
    const fairProb = prob / totalProb;
    return Math.round((1 / fairProb) * 100) / 100;
  });
}

// Format currency
export function formatCurrency(amount: number, currency: string = '$'): string {
  const formatted = Math.abs(amount).toFixed(2);
  const sign = amount < 0 ? '-' : '';
  return `${sign}${currency}${formatted}`;
}

// Format percentage
export function formatPercent(value: number, decimals: number = 2): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(decimals)}%`;
}

// Generate unique ID
export function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}
