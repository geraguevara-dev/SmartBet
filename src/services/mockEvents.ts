import { MockEvent, SportType } from '../types';

// Mock events for live search simulation
const mockEvents: MockEvent[] = [
  // Football
  {
    id: '1',
    name: 'Manchester United vs Liverpool',
    sport: 'FOOTBALL',
    odds: 2.45,
    startTime: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '2',
    name: 'Real Madrid vs Barcelona',
    sport: 'FOOTBALL',
    odds: 1.85,
    startTime: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '3',
    name: 'Bayern Munich vs Dortmund',
    sport: 'FOOTBALL',
    odds: 1.65,
    startTime: new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '4',
    name: 'PSG vs Marseille',
    sport: 'FOOTBALL',
    odds: 1.40,
    startTime: new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '5',
    name: 'Arsenal vs Chelsea',
    sport: 'FOOTBALL',
    odds: 2.10,
    startTime: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
  },

  // Basketball
  {
    id: '6',
    name: 'Lakers vs Warriors',
    sport: 'BASKETBALL',
    odds: 1.95,
    startTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '7',
    name: 'Celtics vs Heat',
    sport: 'BASKETBALL',
    odds: 1.75,
    startTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '8',
    name: 'Bucks vs 76ers',
    sport: 'BASKETBALL',
    odds: 2.20,
    startTime: new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '9',
    name: 'Nuggets vs Suns',
    sport: 'BASKETBALL',
    odds: 1.88,
    startTime: new Date(Date.now() + 9 * 60 * 60 * 1000).toISOString(),
  },

  // Tennis
  {
    id: '10',
    name: 'Djokovic vs Alcaraz',
    sport: 'TENNIS',
    odds: 2.15,
    startTime: new Date(Date.now() + 2.5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '11',
    name: 'Sinner vs Medvedev',
    sport: 'TENNIS',
    odds: 1.72,
    startTime: new Date(Date.now() + 4.5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '12',
    name: 'Swiatek vs Sabalenka',
    sport: 'TENNIS',
    odds: 1.90,
    startTime: new Date(Date.now() + 6.5 * 60 * 60 * 1000).toISOString(),
  },

  // Hockey
  {
    id: '13',
    name: 'Toronto Maple Leafs vs Boston Bruins',
    sport: 'HOCKEY',
    odds: 2.30,
    startTime: new Date(Date.now() + 10 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '14',
    name: 'Edmonton Oilers vs Calgary Flames',
    sport: 'HOCKEY',
    odds: 1.85,
    startTime: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString(),
  },

  // MMA
  {
    id: '15',
    name: 'Jones vs Miocic',
    sport: 'MMA',
    odds: 1.35,
    startTime: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '16',
    name: 'Makhachev vs Oliveira',
    sport: 'MMA',
    odds: 1.55,
    startTime: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
  },

  // Esports
  {
    id: '17',
    name: 'Team Liquid vs Fnatic (CS2)',
    sport: 'ESPORTS',
    odds: 1.80,
    startTime: new Date(Date.now() + 1 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '18',
    name: 'T1 vs Gen.G (LoL)',
    sport: 'ESPORTS',
    odds: 2.05,
    startTime: new Date(Date.now() + 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: '19',
    name: 'NaVi vs Vitality (CS2)',
    sport: 'ESPORTS',
    odds: 1.92,
    startTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
  },
];

// Simulate API search with delay
export async function searchEvents(query: string): Promise<MockEvent[]> {
  // Simulate network delay
  await new Promise(resolve => setTimeout(resolve, 200 + Math.random() * 300));

  if (!query || query.length < 2) {
    return [];
  }

  const lowerQuery = query.toLowerCase();
  return mockEvents.filter(event =>
    event.name.toLowerCase().includes(lowerQuery)
  );
}

// Get event by ID
export function getEventById(id: string): MockEvent | undefined {
  return mockEvents.find(event => event.id === id);
}

// Get events by sport
export function getEventsBySport(sport: SportType): MockEvent[] {
  return mockEvents.filter(event => event.sport === sport);
}

// Get upcoming events
export function getUpcomingEvents(limit: number = 5): MockEvent[] {
  return mockEvents
    .filter(event => new Date(event.startTime) > new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime())
    .slice(0, limit);
}

// Generate random odds fluctuation for simulation
export function getFluctuatedOdds(baseOdds: number): number {
  const fluctuation = (Math.random() - 0.5) * 0.1;
  return Math.round((baseOdds + fluctuation) * 100) / 100;
}
