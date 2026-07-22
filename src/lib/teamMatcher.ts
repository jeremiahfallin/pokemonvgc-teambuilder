import { VGCTeam, TeamMatchResult } from './types';
import { normalizePokemonId, getCleanPokemonName } from './pokemonData';

export function matchTeamAgainstOwned(
  team: VGCTeam,
  ownedSet: Set<string>
): TeamMatchResult {
  const decklist = team.decklist || [];
  const totalCount = decklist.length;

  const ownedPokemon = decklist.filter(p => {
    const norm = normalizePokemonId(p.id || p.name);
    return ownedSet.has(norm);
  });

  const missingPokemon = decklist.filter(p => {
    const norm = normalizePokemonId(p.id || p.name);
    return !ownedSet.has(norm);
  });

  const ownedCount = ownedPokemon.length;
  const missingCount = totalCount - ownedCount;

  let matchTier: '0-away' | '1-away' | '2-away' | 'other' = 'other';
  if (missingCount === 0 && totalCount > 0) {
    matchTier = '0-away';
  } else if (missingCount === 1) {
    matchTier = '1-away';
  } else if (missingCount === 2) {
    matchTier = '2-away';
  }

  const wins = team.record?.wins || 0;
  const losses = team.record?.losses || 0;
  const ties = team.record?.ties || 0;
  const totalGames = wins + losses + ties;
  const winRate = totalGames > 0 ? Math.round((wins / totalGames) * 100) : 0;

  return {
    team,
    ownedCount,
    totalCount,
    missingPokemon,
    ownedPokemon,
    matchTier,
    winRate
  };
}

export function filterAndSortTeamResults(
  results: TeamMatchResult[],
  options: {
    tierFilter: 'all' | '0-away' | '1-away' | '2-away' | 'top-performers';
    minPlayers: number;
    placingFilter: string; // 'all', '1st', 'top4', 'top8', 'top16', 'top32'
    formatFilter: string;
    searchQuery: string;
    sortBy: 'wins' | 'winrate' | 'placing' | 'players' | 'date';
  }
): TeamMatchResult[] {
  return results.filter(res => {
    const { team, matchTier, winRate } = res;

    // Special Tier Filter: Top Performers (1st place, Top 4, or Win Rate >= 70%)
    if (options.tierFilter === 'top-performers') {
      const isTopPerformer = team.placing <= 4 || (winRate >= 70 && team.playerCount >= 12);
      if (!isTopPerformer) return false;
    } else if (options.tierFilter !== 'all' && matchTier !== options.tierFilter) {
      return false;
    }

    // Must be at least 0, 1, or 2 away (exclude 3+ away when viewing buildable)
    if (options.tierFilter === 'all' && matchTier === 'other') {
      return false;
    }

    // Min players filter
    if (team.playerCount < options.minPlayers) {
      return false;
    }

    // Format filter
    if (options.formatFilter !== 'all' && team.format !== options.formatFilter) {
      return false;
    }

    // Placing filter
    if (options.placingFilter === '1st' && team.placing !== 1) return false;
    if (options.placingFilter === 'top4' && team.placing > 4) return false;
    if (options.placingFilter === 'top8' && team.placing > 8) return false;
    if (options.placingFilter === 'top16' && team.placing > 16) return false;
    if (options.placingFilter === 'top32' && team.placing > 32) return false;

    // Search query
    if (options.searchQuery.trim() !== '') {
      const q = options.searchQuery.toLowerCase().trim();
      const matchPlayer = team.player.toLowerCase().includes(q);
      const matchTourney = team.tournamentName.toLowerCase().includes(q);
      const matchPoke = team.decklist.some(p => p.name.toLowerCase().includes(q) || p.id.toLowerCase().includes(q));
      if (!matchPlayer && !matchTourney && !matchPoke) return false;
    }

    return true;
  }).sort((a, b) => {
    if (options.sortBy === 'wins') {
      const aWins = a.team.record?.wins || 0;
      const bWins = b.team.record?.wins || 0;
      if (bWins !== aWins) return bWins - aWins; // Most wins first
      return b.winRate - a.winRate; // Tie-breaker: win rate %
    } else if (options.sortBy === 'winrate') {
      if (b.winRate !== a.winRate) return b.winRate - a.winRate;
      return (b.team.record?.wins || 0) - (a.team.record?.wins || 0);
    } else if (options.sortBy === 'placing') {
      return a.team.placing - b.team.placing;
    } else if (options.sortBy === 'players') {
      return b.team.playerCount - a.team.playerCount;
    } else {
      // Date descending
      return new Date(b.team.tournamentDate).getTime() - new Date(a.team.tournamentDate).getTime();
    }
  });
}

// Archetype Core Summary Interface
export interface CoreArchetypeSummary {
  coreIds: string[];
  coreNames: string[];
  championshipCount: number; // Number of 1st places
  top4Count: number;
  totalTeamsCount: number;
  averageWinRate: number;
}

// Compute top recurring winning Pokémon duos/trios across all scraped tournaments
export function getTopWinningCores(results: TeamMatchResult[], limit: number = 6): CoreArchetypeSummary[] {
  const pairMap = new Map<string, {
    coreIds: string[];
    championshipCount: number;
    top4Count: number;
    totalTeamsCount: number;
    winRates: number[];
  }>();

  results.forEach(res => {
    const { team, winRate } = res;
    const pokeIds = Array.from(new Set(team.decklist.map(p => normalizePokemonId(p.id || p.name)))).sort();

    // Generate pairs
    for (let i = 0; i < pokeIds.length; i++) {
      for (let j = i + 1; j < pokeIds.length; j++) {
        const pairKey = `${pokeIds[i]}__${pokeIds[j]}`;
        if (!pairMap.has(pairKey)) {
          pairMap.set(pairKey, {
            coreIds: [pokeIds[i], pokeIds[j]],
            championshipCount: 0,
            top4Count: 0,
            totalTeamsCount: 0,
            winRates: []
          });
        }
        const entry = pairMap.get(pairKey)!;
        entry.totalTeamsCount++;
        entry.winRates.push(winRate);
        if (team.placing === 1) entry.championshipCount++;
        if (team.placing <= 4) entry.top4Count++;
      }
    }
  });

  const sortedPairs = Array.from(pairMap.values())
    .filter(item => item.totalTeamsCount >= 2) // Must appear in at least 2 teams
    .map(item => {
      const avgWr = Math.round(item.winRates.reduce((a, b) => a + b, 0) / item.winRates.length);
      return {
        coreIds: item.coreIds,
        coreNames: item.coreIds.map(id => getCleanPokemonName(id)),
        championshipCount: item.championshipCount,
        top4Count: item.top4Count,
        totalTeamsCount: item.totalTeamsCount,
        averageWinRate: avgWr
      };
    })
    .sort((a, b) => {
      if (b.championshipCount !== a.championshipCount) return b.championshipCount - a.championshipCount;
      if (b.top4Count !== a.top4Count) return b.top4Count - a.top4Count;
      return b.averageWinRate - a.averageWinRate;
    });

  return sortedPairs.slice(0, limit);
}
