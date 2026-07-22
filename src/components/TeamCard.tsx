'use client';

import React from 'react';
import { Trophy, Users, Calendar, Award, CheckCircle2, AlertCircle, Eye, ExternalLink } from 'lucide-react';
import { TeamMatchResult } from '@/lib/types';
import { getCleanPokemonName, getPokemonSpriteUrl, normalizePokemonId } from '@/lib/pokemonData';

interface TeamCardProps {
  matchResult: TeamMatchResult;
  onViewDetails: (result: TeamMatchResult) => void;
}

export const TeamCard: React.FC<TeamCardProps> = ({ matchResult, onViewDetails }) => {
  const { team, ownedCount, totalCount, missingPokemon, matchTier, winRate } = matchResult;

  const wins = team.record?.wins || 0;
  const losses = team.record?.losses || 0;
  const ties = team.record?.ties || 0;

  // Format placing nicely
  let placingBadge = `${team.placing}th Place`;
  let placingColor = 'bg-slate-800 text-slate-300 border-slate-700';

  if (team.placing === 1) {
    placingBadge = '🏆 1st Place Champion';
    placingColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40 shadow-amber-500/10 shadow-lg';
  } else if (team.placing === 2) {
    placingBadge = '🥈 2nd Place Finalist';
    placingColor = 'bg-slate-300/20 text-slate-200 border-slate-400/40';
  } else if (team.placing === 3 || team.placing === 4) {
    placingBadge = `🥉 Top 4 (${team.placing}rd)`;
    placingColor = 'bg-orange-500/20 text-orange-300 border-orange-500/40';
  } else if (team.placing <= 8) {
    placingBadge = `Top 8 (${team.placing}th)`;
    placingColor = 'bg-purple-500/20 text-purple-300 border-purple-500/40';
  } else if (team.placing <= 16) {
    placingBadge = `Top 16 (${team.placing}th)`;
    placingColor = 'bg-blue-500/20 text-blue-300 border-blue-500/40';
  }

  // Tier status badge
  let tierBadgeText = '';
  let tierBadgeColor = '';

  if (matchTier === '0-away') {
    tierBadgeText = 'Build Now (0 Away)';
    tierBadgeColor = 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40';
  } else if (matchTier === '1-away') {
    tierBadgeText = '1 Pokémon Away';
    tierBadgeColor = 'bg-amber-500/20 text-amber-300 border-amber-500/40';
  } else if (matchTier === '2-away') {
    tierBadgeText = '2 Pokémon Away';
    tierBadgeColor = 'bg-sky-500/20 text-sky-300 border-sky-500/40';
  } else {
    tierBadgeText = `${totalCount - ownedCount} Away`;
    tierBadgeColor = 'bg-slate-800 text-slate-400 border-slate-700';
  }

  const formattedDate = new Date(team.tournamentDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="group bg-slate-900/80 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/40 rounded-2xl p-5 transition-all duration-300 flex flex-col justify-between shadow-lg hover:shadow-2xl hover:shadow-indigo-500/10">
      <div>
        {/* Top Bar: Match Tier & Placing */}
        <div className="flex items-center justify-between gap-2 mb-3">
          <span className={`text-xs px-3 py-1 rounded-full font-bold border flex items-center gap-1.5 ${tierBadgeColor}`}>
            {matchTier === '0-away' ? <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> : <AlertCircle className="w-3.5 h-3.5" />}
            {tierBadgeText}
          </span>

          <span className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${placingColor}`}>
            {placingBadge}
          </span>
        </div>

        {/* Player Name & Match Record */}
        <div className="flex items-baseline justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors truncate max-w-[200px]">
              {team.player}
            </h3>
            {team.country && (
              <span className="text-xs text-slate-400 font-mono px-1.5 py-0.5 rounded bg-slate-800 border border-slate-700">
                {team.country}
              </span>
            )}
          </div>

          <div className="text-right">
            <div className="text-xs font-bold text-emerald-400 font-mono">
              {wins}-{losses}{ties > 0 ? `-${ties}` : ''} ({winRate}%)
            </div>
            <div className="text-[10px] text-slate-500">Match Record</div>
          </div>
        </div>

        {/* Tournament Info Header */}
        <div className="bg-slate-950/80 rounded-xl p-2.5 border border-slate-800/80 mb-4 text-xs space-y-1">
          <div className="font-semibold text-slate-200 truncate flex items-center justify-between">
            <span className="truncate">{team.tournamentName}</span>
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-950 text-indigo-300 border border-indigo-800 ml-2 font-mono shrink-0">
              {team.format}
            </span>
          </div>

          <div className="flex items-center justify-between text-slate-400 text-[11px] pt-1 border-t border-slate-900">
            <span className="flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <strong className="text-slate-200">{team.playerCount}</strong> players in tournament
            </span>
            <span className="flex items-center gap-1 text-slate-500">
              <Calendar className="w-3 h-3" />
              {formattedDate}
            </span>
          </div>
        </div>

        {/* 6 Pokemon Roster Grid */}
        <div className="grid grid-cols-6 gap-1.5 mb-4">
          {team.decklist.map((pokemon, idx) => {
            const normId = normalizePokemonId(pokemon.id || pokemon.name);
            const isOwned = matchResult.ownedPokemon.some(p => normalizePokemonId(p.id || p.name) === normId);
            const cleanName = getCleanPokemonName(pokemon.name || pokemon.id);
            const spriteUrl = getPokemonSpriteUrl(pokemon.id || pokemon.name);

            return (
              <div
                key={idx}
                title={`${cleanName}${pokemon.item ? ` @ ${pokemon.item}` : ''}${isOwned ? ' (Owned)' : ' (Missing)'}`}
                className={`relative flex flex-col items-center p-1.5 rounded-xl border transition-all ${
                  isOwned
                    ? 'bg-emerald-950/30 border-emerald-500/40'
                    : 'bg-rose-950/20 border-rose-500/40 opacity-75'
                }`}
              >
                {/* Status Dot */}
                <div className={`absolute top-1 right-1 w-2 h-2 rounded-full ${isOwned ? 'bg-emerald-400 shadow-sm shadow-emerald-400' : 'bg-rose-500'}`} />

                <div className="w-10 h-10 relative flex items-center justify-center my-0.5">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={spriteUrl}
                    alt={cleanName}
                    className="max-h-full max-w-full object-contain filter"
                    onError={(e) => { (e.target as HTMLElement).style.opacity = '0.3'; }}
                  />
                </div>

                <span className="text-[9px] font-medium text-center truncate w-full text-slate-300">
                  {cleanName.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>

        {/* Missing Pokemon Summary Bar */}
        {missingPokemon.length > 0 ? (
          <div className="bg-rose-950/30 border border-rose-500/30 rounded-xl p-2 mb-4 text-xs">
            <span className="text-rose-400 font-semibold flex items-center gap-1 mb-1">
              <AlertCircle className="w-3.5 h-3.5" />
              Need {missingPokemon.length} Pokémon:
            </span>
            <div className="flex flex-wrap gap-1">
              {missingPokemon.map((p, i) => (
                <span key={i} className="text-[11px] bg-rose-900/40 text-rose-200 border border-rose-700/50 px-2 py-0.5 rounded-md font-medium">
                  {getCleanPokemonName(p.name)}
                </span>
              ))}
            </div>
          </div>
        ) : (
          <div className="bg-emerald-950/30 border border-emerald-500/30 rounded-xl p-2 mb-4 text-xs text-emerald-300 font-semibold flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            Ready to Build! You own all 6 Pokémon.
          </div>
        )}
      </div>

      {/* Footer Action */}
      <button
        onClick={() => onViewDetails(matchResult)}
        className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white font-semibold text-xs transition-all shadow-md cursor-pointer border border-slate-700/80 hover:border-indigo-500"
      >
        <Eye className="w-3.5 h-3.5" />
        View Full Team Movesets & Export
      </button>
    </div>
  );
};
