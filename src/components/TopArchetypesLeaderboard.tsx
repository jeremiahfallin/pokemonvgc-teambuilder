'use client';

import React from 'react';
import { Trophy, Flame, Award, TrendingUp, Search } from 'lucide-react';
import { CoreArchetypeSummary } from '@/lib/teamMatcher';
import { getPokemonSpriteUrl } from '@/lib/pokemonData';

interface TopArchetypesLeaderboardProps {
  topCores: CoreArchetypeSummary[];
  onSelectCoreFilter: (pokemonName: string) => void;
}

export const TopArchetypesLeaderboard: React.FC<TopArchetypesLeaderboardProps> = ({
  topCores,
  onSelectCoreFilter
}) => {
  if (!topCores || topCores.length === 0) return null;

  return (
    <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-5 shadow-xl backdrop-blur-md mb-8">
      <div className="flex items-center justify-between gap-4 mb-4 pb-3 border-b border-slate-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-orange-600 flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
            <Trophy className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              Most Successful VGC Cores & Archetypes
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-semibold border border-amber-500/30">
                Hall of Fame
              </span>
            </h3>
            <p className="text-xs text-slate-400">
              Highest-placing Pokémon duos and winning combinations across scraped Limitless VGC tournaments.
            </p>
          </div>
        </div>
      </div>

      {/* Grid of Top Winning Core Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {topCores.map((core, idx) => (
          <div
            key={idx}
            onClick={() => onSelectCoreFilter(core.coreNames[0])}
            className="group bg-slate-950/80 hover:bg-slate-950 border border-slate-800 hover:border-amber-500/40 rounded-xl p-3 flex items-center justify-between gap-3 transition-all cursor-pointer shadow-md hover:shadow-amber-500/10"
          >
            {/* Core Pokemon Sprites */}
            <div className="flex items-center gap-2">
              <div className="flex -space-x-3 items-center">
                {core.coreIds.map((id, pIdx) => (
                  <div
                    key={pIdx}
                    className="w-10 h-10 rounded-full bg-slate-900 border-2 border-slate-800 flex items-center justify-center p-0.5 relative z-10 shadow-sm"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={getPokemonSpriteUrl(id)}
                      alt={core.coreNames[pIdx]}
                      className="max-h-full max-w-full object-contain"
                      onError={(e) => { (e.target as HTMLElement).style.opacity = '0.3'; }}
                    />
                  </div>
                ))}
              </div>

              <div>
                <h4 className="text-xs font-bold text-slate-200 group-hover:text-amber-300 transition-colors leading-tight">
                  {core.coreNames.join(' + ')}
                </h4>
                <div className="text-[10px] text-slate-400 flex items-center gap-2 mt-0.5">
                  <span>Used in {core.totalTeamsCount} teams</span>
                </div>
              </div>
            </div>

            {/* Core Success Stats */}
            <div className="text-right shrink-0">
              <div className="flex items-center justify-end gap-1.5 text-xs font-black text-amber-400 font-mono">
                {core.championshipCount > 0 ? (
                  <span className="flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-500/30 px-2 py-0.5 rounded-full text-[11px]">
                    🏆 {core.championshipCount} Win{core.championshipCount > 1 ? 's' : ''}
                  </span>
                ) : (
                  <span className="text-slate-300 font-semibold text-[11px]">
                    Top 4 ({core.top4Count})
                  </span>
                )}
              </div>
              <div className="text-[10px] text-emerald-400 font-mono font-bold mt-0.5">
                {core.averageWinRate}% Avg WR
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
