export interface PokemonMember {
  id: string;
  name: string;
  item: string | null;
  ability: string | null;
  attacks: string[];
  nature: string | null;
  tera: string | null;
}

export interface MatchRecord {
  wins: number;
  losses: number;
  ties: number;
}

export interface VGCTeam {
  id: string;
  tournamentId: string;
  tournamentName: string;
  tournamentDate: string;
  format: string;
  playerCount: number;
  organizerId?: number;
  player: string;
  country: string | null;
  placing: number;
  record: MatchRecord;
  decklist: PokemonMember[];
}

export interface TournamentMeta {
  id: string;
  name: string;
  date: string;
  format: string;
  players: number;
  teamsCount: number;
  scrapedAt: string;
}

export interface CacheData {
  lastUpdated: string;
  tournamentsScraped: number;
  totalTeams: number;
  tournaments: TournamentMeta[];
  teams: VGCTeam[];
}

export interface ScraperStatus {
  isRunning: boolean;
  progress: number;
  total: number;
  currentTournamentName: string | null;
  delayMs: number;
  teamsFound: number;
  error: string | null;
  logs: string[];
}

export type MatchTier = '0-away' | '1-away' | '2-away' | 'all';

export interface TeamMatchResult {
  team: VGCTeam;
  ownedCount: number;
  totalCount: number;
  missingPokemon: PokemonMember[];
  ownedPokemon: PokemonMember[];
  matchTier: '0-away' | '1-away' | '2-away' | 'other';
  winRate: number;
}
