import { GoogleGenerativeAI } from '@google/generative-ai';
import { Bet, AppSettings } from '../types';
import {
  calculateWinRate,
  calculateROI,
  calculateTotalPnL,
  getStatsBySport,
  getStatsByOddsRange,
} from '../utils/calculations';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY || '';

let genAI: GoogleGenerativeAI | null = null;

// Initialize Gemini API
function getGenAI(): GoogleGenerativeAI | null {
  if (!API_KEY) {
    console.warn('Gemini API key not configured');
    return null;
  }

  if (!genAI) {
    genAI = new GoogleGenerativeAI(API_KEY);
  }

  return genAI;
}

// Check if API is available
export function isGeminiAvailable(): boolean {
  return Boolean(API_KEY);
}

// Prepare betting data summary for AI
function prepareBettingDataSummary(bets: Bet[], settings: AppSettings): string {
  const settledBets = bets.filter(b => b.status !== 'PENDING');
  const pendingBets = bets.filter(b => b.status === 'PENDING');

  const sportStats = getStatsBySport(bets);
  const oddsStats = getStatsByOddsRange(bets);

  const summary = {
    overview: {
      totalBets: bets.length,
      settledBets: settledBets.length,
      pendingBets: pendingBets.length,
      winRate: calculateWinRate(bets),
      roi: calculateROI(bets),
      totalPnL: calculateTotalPnL(bets),
      startingBankroll: settings.bankroll.startingBankroll,
      currentBankroll: settings.bankroll.currentBankroll,
    },
    strategy: {
      type: settings.strategy.type,
      kellyFraction: settings.strategy.kellyFraction,
      dailyStopLoss: settings.risk.dailyStopLoss,
      maxBetCap: settings.risk.maxBetCap,
    },
    sportBreakdown: sportStats,
    oddsRangeBreakdown: oddsStats,
    recentBets: settledBets
      .slice(0, 20)
      .map(b => ({
        event: b.eventName,
        sport: b.sport,
        odds: b.odds,
        probability: b.probability,
        edge: b.edge,
        stake: b.stake,
        status: b.status,
        clv: b.clv,
        date: b.settledAt || b.createdAt,
      })),
  };

  return JSON.stringify(summary, null, 2);
}

// Generate AI analysis report
export async function generateAnalysisReport(
  bets: Bet[],
  settings: AppSettings
): Promise<string> {
  const ai = getGenAI();

  if (!ai) {
    return 'AI analysis is not available. Please configure the Gemini API key in environment variables (VITE_GEMINI_API_KEY).';
  }

  if (bets.length < 5) {
    return 'Not enough betting data for analysis. Please place at least 5 bets before requesting an AI analysis.';
  }

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const dataSummary = prepareBettingDataSummary(bets, settings);

    const prompt = `You are an expert sports betting analyst and psychology coach. Analyze the following betting history and provide a comprehensive report.

BETTING DATA:
${dataSummary}

Please provide a detailed analysis including:

1. **Performance Overview**
   - Summary of overall results
   - Comparison to expected performance based on stated probabilities

2. **Strengths**
   - Sports or odds ranges where the bettor excels
   - Positive patterns in betting behavior

3. **Areas for Improvement**
   - Sports or odds ranges with poor performance
   - Potential leaks or systematic errors

4. **Psychological Assessment**
   - Signs of tilt or emotional betting
   - Discipline score (stake consistency, following strategy)
   - Chase loss patterns if detected

5. **CLV (Closing Line Value) Analysis**
   - If CLV data is available, assess line shopping efficiency
   - Market timing assessment

6. **Recommendations**
   - Specific actionable advice for improvement
   - Strategy adjustments if needed
   - Bankroll management suggestions

Keep the analysis professional, data-driven, and actionable. Use a supportive but honest tone.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini API error:', error);
    return `Error generating analysis: ${error instanceof Error ? error.message : 'Unknown error'}. Please try again later.`;
  }
}

// Generate quick tip based on current situation
export async function generateQuickTip(
  bets: Bet[],
  settings: AppSettings
): Promise<string> {
  const ai = getGenAI();

  if (!ai) {
    return 'AI tips unavailable';
  }

  try {
    const model = ai.getGenerativeModel({ model: 'gemini-2.0-flash' });

    const recentBets = bets.slice(0, 5);
    const winRate = calculateWinRate(bets);
    const roi = calculateROI(bets);

    const prompt = `You are a sports betting coach. Based on this quick snapshot:
- Recent 5 bets: ${recentBets.map(b => b.status).join(', ') || 'None'}
- Overall Win Rate: ${winRate}%
- Overall ROI: ${roi}%

Provide ONE short, actionable tip (max 2 sentences) for the bettor. Be specific and practical.`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Gemini quick tip error:', error);
    return 'Stay disciplined and trust your process.';
  }
}
