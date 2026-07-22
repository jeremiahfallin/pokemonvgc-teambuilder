'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { Trophy, Filter, ShieldCheck, Zap, Layers, RefreshCw, Search, Award, Sparkles, AlertCircle, Flame } from 'lucide-react';
import { CacheData, MatchTier, TeamMatchResult } from '@/lib/types';
import { matchTeamAgainstOwned, filterAndSortTeamResults, getTopWinningCores } from '@/lib/teamMatcher';
import { normalizePokemonId, POPULAR_META_POKEMON } from '@/lib/pokemonData';
import { PokemonSelector } from '@/components/PokemonSelector';
import { ScraperControls } from '@/components/ScraperControls';
import { TeamCard } from '@/components/TeamCard';
import { TeamDetailModal } from '@/components/TeamDetailModal';
import { TopArchetypesLeaderboard } from '@/components/TopArchetypesLeaderboard';

export default function Home() {
  const [cacheData, setCacheData] = useState<CacheData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [ownedPokemon, setOwnedPokemon] = useState<Set<string>>(new Set());
  const [selectedModalResult, setSelectedModalResult] = useState<TeamMatchResult | null>(null);

  // Filter States - Default format to Regulation M-B
  const [tierFilter, setTierFilter] = useState<MatchTier | 'top-performers'>('all');
  const [minPlayers, setMinPlayers] = useState<number>(0);
  const [placingFilter, setPlacingFilter] = useState<string>('all');
  const [formatFilter, setFormatFilter] = useState<string>('M-B');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'wins' | 'winrate' | 'placing' | 'players' | 'date'>('wins');

  // Load cache data from API
  const loadCacheData = async () => {
    try {
      const res = await fetch('/api/teams');
      if (res.ok) {
        const data: CacheData = await res.json();
        setCacheData(data);
      }
    } catch (err) {
      console.error('Error loading teams:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Load saved owned pokemon from localStorage on mount
  useEffect(() => {
    loadCacheData();

    try {
      const saved = localStorage.getItem('vgc_owned_pokemon');
      if (saved) {
        const parsed: string[] = JSON.parse(saved);
        setOwnedPokemon(new Set(parsed.map(p => normalizePokemonId(p))));
      } else {
        // Default seed with top 15 meta pokemon so user sees immediate results
        const defaultOwned = POPULAR_META_POKEMON.slice(0, 15).map(p => normalizePokemonId(p));
        setOwnedPokemon(new Set(defaultOwned));
      }
    } catch (e) {
      console.error('Error loading owned pokemon from localStorage:', e);
    }
  }, []);

  // Save owned pokemon to localStorage whenever modified
  const saveOwnedToStorage = (newSet: Set<string>) => {
    setOwnedPokemon(newSet);
    try {
      localStorage.setItem('vgc_owned_pokemon', JSON.stringify(Array.from(newSet)));
    } catch (e) {
      console.error('Error saving to localStorage:', e);
    }
  };

  const handleTogglePokemon = (id: string) => {
    const norm = normalizePokemonId(id);
    const updated = new Set(ownedPokemon);
    if (updated.has(norm)) {
      updated.delete(norm);
    } else {
      updated.add(norm);
    }
    saveOwnedToStorage(updated);
  };

  const handleSelectMultiple = (ids: string[]) => {
    const updated = new Set(ownedPokemon);
    ids.forEach(id => updated.add(normalizePokemonId(id)));
    saveOwnedToStorage(updated);
  };

  const handleClearAll = () => {
    saveOwnedToStorage(new Set());
  };

  // Collect all available unique pokemon IDs present in scraped teams
  const allAvailablePokemon = useMemo(() => {
    if (!cacheData || !cacheData.teams) return [];
    const set = new Set<string>();
    cacheData.teams.forEach(t => {
      t.decklist.forEach(p => {
        if (p.id || p.name) {
          set.add(normalizePokemonId(p.id || p.name));
        }
      });
    });
    return Array.from(set);
  }, [cacheData]);

  // Collect unique Regulation M-B legal pokemon IDs from tournament cache
  const regMBPokemon = useMemo(() => {
    if (!cacheData || !cacheData.teams) return [];
    const set = new Set<string>();
    cacheData.teams.forEach(t => {
      if (!t.format || t.format === 'M-B' || t.format.includes('M-B') || t.format.includes('M-A')) {
        t.decklist.forEach(p => {
          if (p.id || p.name) {
            set.add(normalizePokemonId(p.id || p.name));
          }
        });
      }
    });
    return Array.from(set);
  }, [cacheData]);

  // Compute match results for all teams
  const allMatchResults = useMemo(() => {
    if (!cacheData || !cacheData.teams) return [];
    return cacheData.teams.map(team => matchTeamAgainstOwned(team, ownedPokemon));
  }, [cacheData, ownedPokemon]);

  // Compute top winning cores for leaderboard
  const topWinningCores = useMemo(() => {
    return getTopWinningCores(allMatchResults, 6);
  }, [allMatchResults]);

  // Count tier statistics
  const tierCounts = useMemo(() => {
    let buildable0 = 0;
    let buildable1 = 0;
    let buildable2 = 0;
    let topPerformers = 0;

    allMatchResults.forEach(res => {
      if (res.matchTier === '0-away') buildable0++;
      else if (res.matchTier === '1-away') buildable1++;
      else if (res.matchTier === '2-away') buildable2++;

      if (res.team.placing <= 4 || (res.winRate >= 70 && res.team.playerCount >= 12)) {
        topPerformers++;
      }
    });

    return {
      zeroAway: buildable0,
      oneAway: buildable1,
      twoAway: buildable2,
      topPerformers,
      totalBuildable: buildable0 + buildable1 + buildable2
    };
  }, [allMatchResults]);

  // Unique formats list
  const availableFormats = useMemo(() => {
    if (!cacheData || !cacheData.teams) return [];
    const set = new Set<string>();
    cacheData.teams.forEach(t => {
      if (t.format) set.add(t.format);
    });
    return Array.from(set);
  }, [cacheData]);

  // Filtered & Sorted teams for display
  const displayedMatchResults = useMemo(() => {
    return filterAndSortTeamResults(allMatchResults, {
      tierFilter: tierFilter as any,
      minPlayers,
      placingFilter,
      formatFilter,
      searchQuery,
      sortBy
    });
  }, [allMatchResults, tierFilter, minPlayers, placingFilter, formatFilter, searchQuery, sortBy]);

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 font-sans pb-16">
      {/* Background Glow Overlay */}
      <div className="fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-indigo-900/20 via-slate-950 to-slate-950 pointer-events-none z-0" />

      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8">
        {/* App Header & Hero Banner */}
        <header className="mb-8 border-b border-slate-800/80 pb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30 text-xs font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-amber-400" />
                  Regulation M-B Active Pool
                </span>
                <span className="text-xs text-slate-500 font-mono">v1.3</span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-200 to-indigo-400">
                Pokémon VGC Team Builder & Scraper
              </h1>
              <p className="text-sm text-slate-400 mt-1 max-w-2xl">
                Scrapes Limitless VGC tournament records via API to find successful teams in <strong>Regulation M-B</strong> that you can build right now, or are just 1 or 2 Pokémon away from completing.
              </p>
            </div>

            {/* Quick Stats Badges */}
            <div className="flex items-center gap-3">
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center min-w-[100px]">
                <div className="text-xl font-black text-indigo-400 font-mono">
                  {cacheData?.tournamentsScraped || 0}
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Tournaments</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center min-w-[100px]">
                <div className="text-xl font-black text-emerald-400 font-mono">
                  {cacheData?.totalTeams || 0}
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">VGC Teams</div>
              </div>
              <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3 text-center min-w-[100px]">
                <div className="text-xl font-black text-amber-400 font-mono">
                  {regMBPokemon.length}
                </div>
                <div className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">Reg M-B Pokémon</div>
              </div>
            </div>
          </div>
        </header>

        {/* Live Scraper Controls Banner */}
        <ScraperControls onCacheUpdated={loadCacheData} />

        {/* Most Successful Cores Leaderboard */}
        <TopArchetypesLeaderboard
          topCores={topWinningCores}
          onSelectCoreFilter={(pokemonName) => setSearchQuery(pokemonName)}
        />

        {/* Owned Pokemon Collection Picker (Scoped to Regulation M-B) */}
        <PokemonSelector
          allAvailablePokemon={allAvailablePokemon}
          regMBPokemon={regMBPokemon}
          ownedPokemon={ownedPokemon}
          onTogglePokemon={handleTogglePokemon}
          onSelectMultiple={handleSelectMultiple}
          onClearAll={handleClearAll}
        />

        {/* Matcher Filter & Tier Selector */}
        <section className="mb-8">
          <div className="flex flex-col space-y-4">
            {/* Match Tier Tabs */}
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
              <button
                onClick={() => setTierFilter('all')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  tierFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30'
                    : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                }`}
              >
                <Layers className="w-4 h-4" />
                All Matching Teams ({tierCounts.totalBuildable})
              </button>

              <button
                onClick={() => {
                  setTierFilter('top-performers');
                  setSortBy('wins');
                }}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  tierFilter === 'top-performers'
                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-600/30'
                    : 'bg-slate-900 text-amber-300 hover:bg-amber-950/40 border border-amber-500/40'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-300" />
                🏆 Most Successful Teams
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-xs font-mono">
                  {tierCounts.topPerformers}
                </span>
              </button>

              <button
                onClick={() => setTierFilter('0-away')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  tierFilter === '0-away'
                    ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30'
                    : 'bg-slate-900 text-emerald-400 hover:bg-emerald-950/40 border border-emerald-500/30'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                Build Now (0 Away)
                <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 text-xs font-mono">
                  {tierCounts.zeroAway}
                </span>
              </button>

              <button
                onClick={() => setTierFilter('1-away')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  tierFilter === '1-away'
                    ? 'bg-amber-600 text-white shadow-lg shadow-amber-600/30'
                    : 'bg-slate-900 text-amber-400 hover:bg-amber-950/40 border border-amber-500/30'
                }`}
              >
                <Zap className="w-4 h-4" />
                1 Pokémon Away
                <span className="px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-200 text-xs font-mono">
                  {tierCounts.oneAway}
                </span>
              </button>

              <button
                onClick={() => setTierFilter('2-away')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
                  tierFilter === '2-away'
                    ? 'bg-sky-600 text-white shadow-lg shadow-sky-600/30'
                    : 'bg-slate-900 text-sky-400 hover:bg-sky-950/40 border border-sky-500/30'
                }`}
              >
                <Filter className="w-4 h-4" />
                2 Pokémon Away
                <span className="px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-200 text-xs font-mono">
                  {tierCounts.twoAway}
                </span>
              </button>
            </div>

            {/* Detailed Filter Controls */}
            <div className="bg-slate-900/60 p-4 rounded-xl border border-slate-800 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
              {/* Search filter */}
              <div>
                <label className="block text-slate-400 font-medium mb-1">Search Team / Player</label>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
                  <input
                    type="text"
                    placeholder="Player or Pokémon name..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                  />
                </div>
              </div>

              {/* Tournament Size Filter */}
              <div>
                <label className="block text-slate-400 font-medium mb-1">Min Tournament Players</label>
                <select
                  value={minPlayers}
                  onChange={e => setMinPlayers(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value={0}>Any Size</option>
                  <option value={10}>10+ Players</option>
                  <option value={20}>20+ Players</option>
                  <option value={50}>50+ Players</option>
                  <option value={100}>100+ Players (Major)</option>
                </select>
              </div>

              {/* Placing Filter */}
              <div>
                <label className="block text-slate-400 font-medium mb-1">Tournament Finish</label>
                <select
                  value={placingFilter}
                  onChange={e => setPlacingFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="all">All Finishes</option>
                  <option value="1st">🏆 1st Place Only</option>
                  <option value="top4">Top 4 Finishers</option>
                  <option value="top8">Top 8 Finishers</option>
                  <option value="top16">Top 16 Finishers</option>
                  <option value="top32">Top 32 Finishers</option>
                </select>
              </div>

              {/* Format Filter */}
              <div>
                <label className="block text-slate-400 font-medium mb-1">VGC Format</label>
                <select
                  value={formatFilter}
                  onChange={e => setFormatFilter(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="M-B">Regulation M-B (Active)</option>
                  <option value="all">All Formats</option>
                  {availableFormats.filter(f => f !== 'M-B').map(fmt => (
                    <option key={fmt} value={fmt}>Format {fmt}</option>
                  ))}
                </select>
              </div>

              {/* Sort By */}
              <div>
                <label className="block text-slate-400 font-medium mb-1">Sort Teams By</label>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value as any)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  <option value="wins">🔥 Most Tournament Wins (Win Record)</option>
                  <option value="winrate">⚡ Highest Win Rate %</option>
                  <option value="placing">🏆 Best Tournament Placing</option>
                  <option value="players">👥 Largest Tournament Size</option>
                  <option value="date">📅 Most Recent Date</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        {/* Team Cards Grid Results */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              {tierFilter === 'top-performers' ? '🏆 Most Successful VGC Teams (Sorted by Win Record)' : 'Matching Regulation M-B Teams'}
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-slate-800 text-slate-300 border border-slate-700 font-mono">
                {displayedMatchResults.length} teams found
              </span>
            </h2>
            {ownedPokemon.size === 0 && (
              <span className="text-xs text-amber-400 flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5" />
                Select owned Pokémon above to see matching teams.
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="py-20 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
              <p className="text-sm text-slate-400">Loading VGC tournament cache from Limitless API...</p>
            </div>
          ) : displayedMatchResults.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {displayedMatchResults.map(result => (
                <TeamCard
                  key={result.team.id}
                  matchResult={result}
                  onViewDetails={(res) => setSelectedModalResult(res)}
                />
              ))}
            </div>
          ) : (
            <div className="bg-slate-900/40 border border-slate-800/80 rounded-2xl p-12 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-slate-800 flex items-center justify-center text-slate-500 mx-auto">
                <Filter className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No Matching Teams Found</h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                Try selecting more Pokémon in your box, or relaxing your tournament finish and player filters.
              </p>
            </div>
          )}
        </section>

        {/* Modal View */}
        <TeamDetailModal
          result={selectedModalResult}
          onClose={() => setSelectedModalResult(null)}
        />
      </div>
    </main>
  );
}
