'use client';

import React, { useState, useMemo } from 'react';
import { Search, CheckCircle2, Sparkles, Trash2, CheckSquare, Layers, ShieldCheck } from 'lucide-react';
import { getCleanPokemonName, getPokemonSpriteUrl, POPULAR_META_POKEMON, normalizePokemonId } from '@/lib/pokemonData';

interface PokemonSelectorProps {
  allAvailablePokemon: string[]; // List of all pokemon IDs present across all scraped teams
  regMBPokemon: string[]; // List of pokemon legal in Regulation M-B
  ownedPokemon: Set<string>;
  onTogglePokemon: (id: string) => void;
  onSelectMultiple: (ids: string[]) => void;
  onClearAll: () => void;
}

export const PokemonSelector: React.FC<PokemonSelectorProps> = ({
  allAvailablePokemon,
  regMBPokemon,
  ownedPokemon,
  onTogglePokemon,
  onSelectMultiple,
  onClearAll
}) => {
  const [search, setSearch] = useState('');
  const [activeFilter, setActiveFilter] = useState<'reg-mb' | 'all' | 'meta' | 'owned' | 'unowned'>('reg-mb');
  const [isExpanded, setIsExpanded] = useState(true);

  // Set of Reg M-B pokemon normalized IDs
  const regMBSet = useMemo(() => {
    return new Set(regMBPokemon.map(p => normalizePokemonId(p)));
  }, [regMBPokemon]);

  // Combine scraped pokemon with popular meta pokemon
  const fullPokemonList = useMemo(() => {
    const set = new Set<string>();
    allAvailablePokemon.forEach(p => set.add(normalizePokemonId(p)));
    POPULAR_META_POKEMON.forEach(p => set.add(normalizePokemonId(p)));
    return Array.from(set).sort((a, b) => {
      const aName = getCleanPokemonName(a);
      const bName = getCleanPokemonName(b);
      return aName.localeCompare(bName);
    });
  }, [allAvailablePokemon]);

  const filteredPokemon = useMemo(() => {
    return fullPokemonList.filter(id => {
      const cleanName = getCleanPokemonName(id).toLowerCase();
      const normId = normalizePokemonId(id);

      if (search.trim() !== '' && !cleanName.includes(search.toLowerCase()) && !normId.includes(search.toLowerCase())) {
        return false;
      }

      if (activeFilter === 'reg-mb') {
        return regMBSet.has(normId);
      }
      if (activeFilter === 'meta') {
        return POPULAR_META_POKEMON.includes(normId);
      }
      if (activeFilter === 'owned') {
        return ownedPokemon.has(normId);
      }
      if (activeFilter === 'unowned') {
        return !ownedPokemon.has(normId);
      }

      return true;
    });
  }, [fullPokemonList, search, activeFilter, ownedPokemon, regMBSet]);

  const handleSelectRegMBMeta = () => {
    const metaRegMB = POPULAR_META_POKEMON
      .map(p => normalizePokemonId(p))
      .filter(p => regMBSet.size === 0 || regMBSet.has(p));
    onSelectMultiple(metaRegMB);
  };

  const handleSelectAllFiltered = () => {
    onSelectMultiple(filteredPokemon);
  };

  return (
    <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-xl backdrop-blur-md mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-indigo-600 to-purple-500 flex items-center justify-center text-white shadow-lg shadow-indigo-500/20">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              My Pokémon Box
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 font-medium border border-indigo-500/30">
                {ownedPokemon.size} Owned
              </span>
              <span className="text-xs px-2.5 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-medium border border-amber-500/30 flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" />
                Regulation M-B Scoped
              </span>
            </h2>
            <p className="text-xs text-slate-400">
              Select Pokémon you own in Regulation M-B to find successful tournament teams you can build.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSelectRegMBMeta}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-indigo-600/20 hover:bg-indigo-600/30 text-indigo-300 border border-indigo-500/30 transition-all cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Select Reg M-B Meta Staples
          </button>
          <button
            onClick={handleSelectAllFiltered}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-all cursor-pointer"
          >
            <CheckSquare className="w-3.5 h-3.5" />
            Select Filtered ({filteredPokemon.length})
          </button>
          {ownedPokemon.size > 0 && (
            <button
              onClick={onClearAll}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-400 border border-rose-500/20 transition-all cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Clear Selection
            </button>
          )}
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="text-xs text-slate-400 hover:text-slate-200 underline ml-2 cursor-pointer"
          >
            {isExpanded ? 'Collapse Box' : 'Expand Box'}
          </button>
        </div>
      </div>

      {isExpanded && (
        <>
          {/* Controls: Search and Filter Tabs */}
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search Regulation M-B Pokémon (e.g. Chandelure, Rotom, Infernape)..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
              {search && (
                <button
                  onClick={() => setSearch('')}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-500 hover:text-slate-300"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800 self-start overflow-x-auto max-w-full">
              <button
                onClick={() => setActiveFilter('reg-mb')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all flex items-center gap-1 shrink-0 ${
                  activeFilter === 'reg-mb'
                    ? 'bg-amber-600 text-white shadow-sm font-semibold'
                    : 'text-amber-400/80 hover:text-amber-300'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Regulation M-B ({regMBPokemon.length})
              </button>
              <button
                onClick={() => setActiveFilter('all')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  activeFilter === 'all'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                All Pokémon ({fullPokemonList.length})
              </button>
              <button
                onClick={() => setActiveFilter('meta')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  activeFilter === 'meta'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Meta Staples
              </button>
              <button
                onClick={() => setActiveFilter('owned')}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 ${
                  activeFilter === 'owned'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                Owned ({ownedPokemon.size})
              </button>
            </div>
          </div>

          {/* Grid of Pokemon Selection Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8 gap-2.5 max-h-72 overflow-y-auto pr-1 custom-scrollbar">
            {filteredPokemon.map(id => {
              const isOwned = ownedPokemon.has(id);
              const name = getCleanPokemonName(id);
              const spriteUrl = getPokemonSpriteUrl(id);

              return (
                <button
                  key={id}
                  onClick={() => onTogglePokemon(id)}
                  className={`group relative flex flex-col items-center p-2 rounded-xl border transition-all text-left cursor-pointer select-none ${
                    isOwned
                      ? 'bg-emerald-950/40 border-emerald-500/50 shadow-md shadow-emerald-950/30'
                      : 'bg-slate-950/50 border-slate-800/80 hover:border-slate-700 hover:bg-slate-900/60'
                  }`}
                >
                  <div className="absolute top-1.5 right-1.5 z-10">
                    <CheckCircle2
                      className={`w-4 h-4 transition-transform ${
                        isOwned ? 'text-emerald-400 scale-110' : 'text-slate-700 opacity-40 group-hover:opacity-70'
                      }`}
                    />
                  </div>

                  <div className="w-14 h-14 relative flex items-center justify-center my-1">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={spriteUrl}
                      alt={name}
                      className={`max-h-full max-w-full object-contain filter transition-all ${
                        isOwned ? 'drop-shadow-[0_2px_8px_rgba(16,185,129,0.3)] scale-105' : 'grayscale-[40%] opacity-70 group-hover:grayscale-0 group-hover:opacity-100'
                      }`}
                      onError={(e) => {
                        (e.target as HTMLElement).style.display = 'none';
                      }}
                    />
                  </div>

                  <span className={`text-[11px] font-medium text-center truncate w-full px-1 ${
                    isOwned ? 'text-emerald-200 font-semibold' : 'text-slate-400 group-hover:text-slate-200'
                  }`}>
                    {name}
                  </span>
                </button>
              );
            })}

            {filteredPokemon.length === 0 && (
              <div className="col-span-full py-8 text-center text-slate-500 text-sm">
                No Pokémon match your search or Regulation M-B filter criteria.
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
