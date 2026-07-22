'use client';

import React, { useState } from 'react';
import { X, Copy, Check, Shield, Zap, Sparkles, Award, Users, Calendar } from 'lucide-react';
import { TeamMatchResult, PokemonMember } from '@/lib/types';
import { getCleanPokemonName, getPokemonSpriteUrl, normalizePokemonId } from '@/lib/pokemonData';

interface TeamDetailModalProps {
  result: TeamMatchResult | null;
  onClose: () => void;
}

export const TeamDetailModal: React.FC<TeamDetailModalProps> = ({ result, onClose }) => {
  const [copied, setCopied] = useState(false);

  if (!result) return null;

  const { team, missingPokemon, ownedPokemon, winRate } = result;

  const exportToShowdown = () => {
    let text = '';
    team.decklist.forEach(p => {
      const cleanName = getCleanPokemonName(p.name);
      text += `${cleanName}`;
      if (p.item) text += ` @ ${p.item}`;
      text += '\n';
      if (p.ability) text += `Ability: ${p.ability}\n`;
      if (p.tera) text += `Tera Type: ${p.tera}\n`;
      if (p.nature) text += `${p.nature} Nature\n`;
      if (p.attacks && p.attacks.length > 0) {
        p.attacks.forEach(m => {
          text += `- ${m}\n`;
        });
      }
      text += '\n';
    });

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formattedDate = new Date(team.tournamentDate).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-start justify-between">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-2xl font-bold text-white">
                {team.player}&apos;s Team
              </h2>
              {team.country && (
                <span className="text-xs px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-slate-300 font-mono">
                  {team.country}
                </span>
              )}
              <span className="text-xs px-3 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
                {team.placing === 1 ? '🏆 1st Place Champion' : `${team.placing}th Place`}
              </span>
            </div>

            <p className="text-xs text-slate-400 flex items-center gap-4 mt-1">
              <span><strong>{team.tournamentName}</strong> ({team.format})</span>
              <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-indigo-400" /> {team.playerCount} Players</span>
              <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" /> {formattedDate}</span>
              <span className="text-emerald-400 font-mono font-bold">
                {team.record.wins}-{team.record.losses}{team.record.ties ? `-${team.record.ties}` : ''} ({winRate}%)
              </span>
            </p>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-all"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: 6 Pokemon Cards Grid */}
        <div className="p-6 overflow-y-auto custom-scrollbar space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {team.decklist.map((pokemon, idx) => {
              const normId = normalizePokemonId(pokemon.id || pokemon.name);
              const isOwned = ownedPokemon.some(p => normalizePokemonId(p.id || p.name) === normId);
              const cleanName = getCleanPokemonName(pokemon.name);
              const spriteUrl = getPokemonSpriteUrl(pokemon.id || pokemon.name);

              return (
                <div
                  key={idx}
                  className={`p-4 rounded-xl border flex flex-col justify-between ${
                    isOwned
                      ? 'bg-slate-950/80 border-emerald-500/40'
                      : 'bg-rose-950/20 border-rose-500/40'
                  }`}
                >
                  <div>
                    {/* Pokemon Header */}
                    <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-slate-800">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 relative flex items-center justify-center shrink-0">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={spriteUrl}
                            alt={cleanName}
                            className="max-h-full max-w-full object-contain"
                            onError={(e) => { (e.target as HTMLElement).style.opacity = '0.3'; }}
                          />
                        </div>

                        <div>
                          <h4 className="font-bold text-white text-base leading-tight">
                            {cleanName}
                          </h4>
                          {pokemon.item && (
                            <div className="text-xs text-indigo-300 font-medium">
                              @ {pokemon.item}
                            </div>
                          )}
                        </div>
                      </div>

                      <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold border ${
                        isOwned
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }`}>
                        {isOwned ? 'Owned' : 'Missing'}
                      </span>
                    </div>

                    {/* Stats & Attributes */}
                    <div className="grid grid-cols-2 gap-1.5 text-xs mb-3 text-slate-300">
                      {pokemon.ability && (
                        <div className="bg-slate-900/90 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Ability</span>
                          <span className="font-medium text-slate-200">{pokemon.ability}</span>
                        </div>
                      )}
                      {pokemon.tera && (
                        <div className="bg-slate-900/90 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Tera Type</span>
                          <span className="font-medium text-amber-300">{pokemon.tera}</span>
                        </div>
                      )}
                      {pokemon.nature && (
                        <div className="bg-slate-900/90 p-1.5 rounded-lg border border-slate-800">
                          <span className="text-[10px] text-slate-500 block">Nature</span>
                          <span className="font-medium text-slate-200">{pokemon.nature}</span>
                        </div>
                      )}
                    </div>

                    {/* Moves List */}
                    {pokemon.attacks && pokemon.attacks.length > 0 && (
                      <div className="space-y-1">
                        <span className="text-[10px] uppercase font-bold text-slate-500 tracking-wider">Moveset</span>
                        <div className="grid grid-cols-1 gap-1">
                          {pokemon.attacks.map((move, mIdx) => (
                            <div key={mIdx} className="bg-slate-900 px-2.5 py-1 rounded-md text-xs text-slate-200 border border-slate-800 font-medium flex items-center gap-1.5">
                              <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                              {move}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-between">
          <div className="text-xs text-slate-400">
            {missingPokemon.length === 0 ? (
              <span className="text-emerald-400 font-semibold">You own 6/6 Pokémon on this team!</span>
            ) : (
              <span>You own {ownedPokemon.length}/6 Pokémon on this team ({missingPokemon.length} missing).</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={exportToShowdown}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs transition-all shadow-lg shadow-indigo-600/20 cursor-pointer"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-300" /> : <Copy className="w-4 h-4" />}
              {copied ? 'Copied to Clipboard!' : 'Copy Showdown Paste'}
            </button>
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-all cursor-pointer border border-slate-700"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
