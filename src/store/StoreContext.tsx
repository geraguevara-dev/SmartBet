import React, { createContext, useContext, useReducer, useEffect, useCallback } from 'react';
import {
  AppState,
  AppAction,
  AppSettings,
  Bet,
  Toast,
  TabType,
  DEFAULT_SETTINGS,
} from '../types';
import { calculateCurrentBankroll } from '../utils/calculations';
import { v4 as uuidv4 } from 'uuid';

const STORAGE_KEY_SETTINGS = 'smartbet_settings';
const STORAGE_KEY_BETS = 'smartbet_bets';

// Load initial state from localStorage
function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const stored = localStorage.getItem(key);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (error) {
    console.error(`Error loading ${key} from localStorage:`, error);
  }
  return defaultValue;
}

// Save to localStorage
function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.error(`Error saving ${key} to localStorage:`, error);
  }
}

// Initial state
const initialState: AppState = {
  settings: loadFromStorage<AppSettings>(STORAGE_KEY_SETTINGS, DEFAULT_SETTINGS),
  bets: loadFromStorage<Bet[]>(STORAGE_KEY_BETS, []),
  toasts: [],
  activeTab: 'dashboard',
  isAuthenticated: false,
  isLoading: true,
};

// Reducer
function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_SETTINGS': {
      const newSettings = { ...state.settings, ...action.payload };
      saveToStorage(STORAGE_KEY_SETTINGS, newSettings);
      return { ...state, settings: newSettings };
    }

    case 'ADD_BET': {
      const newBets = [action.payload, ...state.bets];
      saveToStorage(STORAGE_KEY_BETS, newBets);

      // Update bankroll for settled bets
      const currentBankroll = calculateCurrentBankroll(
        state.settings.bankroll.startingBankroll,
        newBets,
        state.settings.bankroll.totalDeposits,
        state.settings.bankroll.totalWithdrawals
      );

      const newSettings = {
        ...state.settings,
        bankroll: { ...state.settings.bankroll, currentBankroll }
      };
      saveToStorage(STORAGE_KEY_SETTINGS, newSettings);

      return { ...state, bets: newBets, settings: newSettings };
    }

    case 'UPDATE_BET': {
      const newBets = state.bets.map(bet =>
        bet.id === action.payload.id
          ? { ...bet, ...action.payload.updates }
          : bet
      );
      saveToStorage(STORAGE_KEY_BETS, newBets);

      // Recalculate bankroll
      const currentBankroll = calculateCurrentBankroll(
        state.settings.bankroll.startingBankroll,
        newBets,
        state.settings.bankroll.totalDeposits,
        state.settings.bankroll.totalWithdrawals
      );

      const newSettings = {
        ...state.settings,
        bankroll: { ...state.settings.bankroll, currentBankroll }
      };
      saveToStorage(STORAGE_KEY_SETTINGS, newSettings);

      return { ...state, bets: newBets, settings: newSettings };
    }

    case 'DELETE_BET': {
      const newBets = state.bets.filter(bet => bet.id !== action.payload);
      saveToStorage(STORAGE_KEY_BETS, newBets);

      // Recalculate bankroll
      const currentBankroll = calculateCurrentBankroll(
        state.settings.bankroll.startingBankroll,
        newBets,
        state.settings.bankroll.totalDeposits,
        state.settings.bankroll.totalWithdrawals
      );

      const newSettings = {
        ...state.settings,
        bankroll: { ...state.settings.bankroll, currentBankroll }
      };
      saveToStorage(STORAGE_KEY_SETTINGS, newSettings);

      return { ...state, bets: newBets, settings: newSettings };
    }

    case 'SET_BETS': {
      saveToStorage(STORAGE_KEY_BETS, action.payload);
      return { ...state, bets: action.payload };
    }

    case 'ADD_TOAST':
      return { ...state, toasts: [...state.toasts, action.payload] };

    case 'REMOVE_TOAST':
      return { ...state, toasts: state.toasts.filter(t => t.id !== action.payload) };

    case 'SET_TAB':
      return { ...state, activeTab: action.payload };

    case 'SET_AUTHENTICATED':
      return { ...state, isAuthenticated: action.payload };

    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };

    case 'COMPLETE_ONBOARDING': {
      const newSettings = { ...action.payload, onboardingCompleted: true };
      saveToStorage(STORAGE_KEY_SETTINGS, newSettings);
      return { ...state, settings: newSettings, isAuthenticated: true };
    }

    case 'RESET_APP': {
      localStorage.removeItem(STORAGE_KEY_SETTINGS);
      localStorage.removeItem(STORAGE_KEY_BETS);
      return {
        ...initialState,
        settings: DEFAULT_SETTINGS,
        bets: [],
        isAuthenticated: false,
        isLoading: false,
      };
    }

    case 'IMPORT_DATA': {
      saveToStorage(STORAGE_KEY_SETTINGS, action.payload.settings);
      saveToStorage(STORAGE_KEY_BETS, action.payload.bets);
      return {
        ...state,
        settings: action.payload.settings,
        bets: action.payload.bets,
      };
    }

    default:
      return state;
  }
}

// Context types
interface StoreContextType {
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
  // Helper functions
  addToast: (type: Toast['type'], message: string, duration?: number) => void;
  setTab: (tab: TabType) => void;
  addBet: (bet: Omit<Bet, 'id' | 'createdAt'>) => void;
  updateBet: (id: string, updates: Partial<Bet>) => void;
  deleteBet: (id: string) => void;
  settleBet: (id: string, status: Bet['status'], closingOdds?: number, returnAmount?: number) => void;
}

const StoreContext = createContext<StoreContextType | undefined>(undefined);

// Provider component
export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(appReducer, initialState);

  // Initialize app
  useEffect(() => {
    // Check if PIN is required
    const hasPin = state.settings.profile.pin;
    const isOnboarded = state.settings.onboardingCompleted;

    if (!isOnboarded) {
      dispatch({ type: 'SET_AUTHENTICATED', payload: false });
    } else if (!hasPin) {
      dispatch({ type: 'SET_AUTHENTICATED', payload: true });
    }
    // If has PIN, wait for user to enter it

    dispatch({ type: 'SET_LOADING', payload: false });
  }, []);

  // Add toast notification
  const addToast = useCallback((type: Toast['type'], message: string, duration: number = 3000) => {
    const id = uuidv4();
    dispatch({ type: 'ADD_TOAST', payload: { id, type, message, duration } });
    setTimeout(() => {
      dispatch({ type: 'REMOVE_TOAST', payload: id });
    }, duration);
  }, []);

  // Set active tab
  const setTab = useCallback((tab: TabType) => {
    dispatch({ type: 'SET_TAB', payload: tab });
  }, []);

  // Add new bet
  const addBet = useCallback((betData: Omit<Bet, 'id' | 'createdAt'>) => {
    const bet: Bet = {
      ...betData,
      id: uuidv4(),
      createdAt: new Date().toISOString(),
    };
    dispatch({ type: 'ADD_BET', payload: bet });
    addToast('success', 'Bet placed successfully');

    // Vibration feedback on mobile
    if ('vibrate' in navigator) {
      navigator.vibrate(50);
    }
  }, [addToast]);

  // Update bet
  const updateBet = useCallback((id: string, updates: Partial<Bet>) => {
    dispatch({ type: 'UPDATE_BET', payload: { id, updates } });
  }, []);

  // Delete bet
  const deleteBet = useCallback((id: string) => {
    dispatch({ type: 'DELETE_BET', payload: id });
    addToast('info', 'Bet deleted');
  }, [addToast]);

  // Settle bet
  const settleBet = useCallback((
    id: string,
    status: Bet['status'],
    closingOdds?: number,
    returnAmount?: number
  ) => {
    const bet = state.bets.find(b => b.id === id);
    if (!bet) return;

    const updates: Partial<Bet> = {
      status,
      settledAt: new Date().toISOString(),
    };

    if (closingOdds !== undefined) {
      updates.closingOdds = closingOdds;
      updates.clv = Math.round(((bet.odds / closingOdds) - 1) * 10000) / 100;
    }

    if (returnAmount !== undefined) {
      updates.returnAmount = returnAmount;
    }

    dispatch({ type: 'UPDATE_BET', payload: { id, updates } });

    const statusMessages = {
      WON: 'Bet settled as WON!',
      LOST: 'Bet settled as LOST',
      VOID: 'Bet voided',
      PENDING: 'Bet status updated',
    };

    addToast(status === 'WON' ? 'success' : 'info', statusMessages[status]);
  }, [state.bets, addToast]);

  const value: StoreContextType = {
    state,
    dispatch,
    addToast,
    setTab,
    addBet,
    updateBet,
    deleteBet,
    settleBet,
  };

  return (
    <StoreContext.Provider value={value}>
      {children}
    </StoreContext.Provider>
  );
}

// Custom hook to use the store
export function useStore(): StoreContextType {
  const context = useContext(StoreContext);
  if (context === undefined) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return context;
}

// Selector hooks for optimized re-renders
export function useSettings() {
  const { state } = useStore();
  return state.settings;
}

export function useBets() {
  const { state } = useStore();
  return state.bets;
}

export function useActiveTab() {
  const { state, setTab } = useStore();
  return { activeTab: state.activeTab, setTab };
}

export function useToasts() {
  const { state } = useStore();
  return state.toasts;
}
