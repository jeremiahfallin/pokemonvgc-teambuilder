'use client';

import React, { useState, useEffect } from 'react';
import { Play, Square, RefreshCw, ShieldAlert, Terminal, Clock, Activity, CheckCircle, ChevronDown, ChevronUp } from 'lucide-react';
import { ScraperStatus } from '@/lib/types';

interface ScraperControlsProps {
  onCacheUpdated: () => void;
}

export const ScraperControls: React.FC<ScraperControlsProps> = ({ onCacheUpdated }) => {
  const [status, setStatus] = useState<ScraperStatus>({
    isRunning: false,
    progress: 0,
    total: 0,
    currentTournamentName: null,
    delayMs: 1500,
    teamsFound: 0,
    error: null,
    logs: []
  });

  const [delayInput, setDelayInput] = useState<number>(1500);
  const [maxTourneys, setMaxTourneys] = useState<number>(15);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [loadingAction, setLoadingAction] = useState<boolean>(false);

  const fetchStatus = async () => {
    try {
      const res = await fetch('/api/scrape');
      if (res.ok) {
        const data: ScraperStatus = await res.json();
        setStatus(data);
        if (data.isRunning) {
          onCacheUpdated();
        }
      }
    } catch (e) {
      console.error('Failed fetching scraper status:', e);
    }
  };

  useEffect(() => {
    fetchStatus();
    const interval = setInterval(fetchStatus, 2500);
    return () => clearInterval(interval);
  }, []);

  const handleStartScrape = async () => {
    setLoadingAction(true);
    try {
      const res = await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'start', delayMs: delayInput, maxTournaments: maxTourneys })
      });
      if (res.ok) {
        fetchStatus();
        setIsExpanded(true);
      }
    } catch (e) {
      console.error('Start scrape error:', e);
    } finally {
      setLoadingAction(false);
    }
  };

  const handleStopScrape = async () => {
    setLoadingAction(true);
    try {
      await fetch('/api/scrape', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'stop' })
      });
      fetchStatus();
    } catch (e) {
      console.error('Stop scrape error:', e);
    } finally {
      setLoadingAction(false);
    }
  };

  const progressPercent = status.total > 0 ? Math.round((status.progress / status.total) * 100) : 0;

  return (
    <div className="bg-slate-900/90 border border-indigo-500/20 rounded-2xl p-4 sm:p-5 shadow-xl backdrop-blur-md mb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        {/* Header Title & Live Status */}
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-lg ${
            status.isRunning
              ? 'bg-gradient-to-tr from-amber-500 to-orange-600 animate-pulse shadow-amber-500/30'
              : 'bg-gradient-to-tr from-slate-700 to-slate-800 shadow-slate-900/50'
          }`}>
            <Activity className="w-5 h-5" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-bold text-white">
                Limitless VGC Live Scraper
              </h3>
              <span className={`text-xs px-2.5 py-0.5 rounded-full font-medium flex items-center gap-1 border ${
                status.isRunning
                  ? 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  : 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
              }`}>
                {status.isRunning ? (
                  <>
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    Scraping in progress ({status.progress}/{status.total})
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-3 h-3 text-emerald-400" />
                    Ready (Respecting Rate Limit)
                  </>
                )}
              </span>
            </div>
            <p className="text-xs text-slate-400 mt-0.5">
              Queries <code className="text-indigo-300 font-mono">play.limitlesstcg.com/api</code> with a slow delay buffer to prevent rate limit blocks.
            </p>
          </div>
        </div>

        {/* Action buttons & Expand toggle */}
        <div className="flex items-center gap-2">
          {status.isRunning ? (
            <button
              onClick={handleStopScrape}
              disabled={loadingAction}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-rose-600 hover:bg-rose-500 text-white shadow-lg shadow-rose-600/20 transition-all cursor-pointer"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Stop Scraper
            </button>
          ) : (
            <button
              onClick={handleStartScrape}
              disabled={loadingAction}
              className="flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20 transition-all cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Start Slow Scrape
            </button>
          )}

          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 transition-all cursor-pointer"
            title={isExpanded ? 'Hide Scraper Details' : 'Show Scraper Details'}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Progress Bar (Visible when running) */}
      {status.isRunning && (
        <div className="mt-4 pt-3 border-t border-slate-800/80">
          <div className="flex justify-between items-center text-xs mb-1.5">
            <span className="text-amber-300 font-medium truncate max-w-[70%]">
              Scraping: {status.currentTournamentName || 'Preparing...'}
            </span>
            <span className="text-slate-400 font-mono">
              {progressPercent}% ({status.teamsFound} teams collected)
            </span>
          </div>
          <div className="w-full bg-slate-950 h-2 rounded-full overflow-hidden border border-slate-800">
            <div
              className="bg-gradient-to-r from-amber-500 to-orange-500 h-full rounded-full transition-all duration-500"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      )}

      {/* Expanded Controls & Console Logs */}
      {isExpanded && (
        <div className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Rate limit & Scraper options */}
          <div className="bg-slate-950/70 p-3.5 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
              <Clock className="w-4 h-4 text-indigo-400" />
              Rate Limiting Settings
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Delay Between Requests: <span className="text-white font-mono">{delayInput}ms</span> ({(delayInput / 1000).toFixed(1)}s)
              </label>
              <input
                type="range"
                min="1000"
                max="5000"
                step="250"
                disabled={status.isRunning}
                value={delayInput}
                onChange={e => setDelayInput(Number(e.target.value))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <span className="text-[10px] text-slate-500 block mt-0.5">
                Recommended: 1500ms–2000ms to avoid 429 rate limit errors.
              </span>
            </div>

            <div>
              <label className="block text-[11px] text-slate-400 mb-1">
                Max Tournaments to Scrape: <span className="text-white font-mono">{maxTourneys}</span>
              </label>
              <select
                value={maxTourneys}
                disabled={status.isRunning}
                onChange={e => setMaxTourneys(Number(e.target.value))}
                className="w-full bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-indigo-500"
              >
                <option value={5}>5 Recent Tournaments</option>
                <option value={15}>15 Recent Tournaments</option>
                <option value={30}>30 Recent Tournaments</option>
                <option value={50}>50 All Tournaments</option>
              </select>
            </div>
          </div>

          {/* Log Console Output */}
          <div className="md:col-span-2 bg-slate-950 p-3.5 rounded-xl border border-slate-800 flex flex-col">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400 mb-2">
              <span className="flex items-center gap-1.5 font-mono text-[11px]">
                <Terminal className="w-3.5 h-3.5 text-emerald-400" />
                Scraper Terminal Logs
              </span>
              <span className="text-[10px] text-slate-500">Real-time status feed</span>
            </div>

            <div className="bg-black/60 rounded-lg p-2.5 font-mono text-[11px] text-slate-300 h-32 overflow-y-auto custom-scrollbar space-y-1">
              {status.logs.length > 0 ? (
                status.logs.map((log, idx) => (
                  <div key={idx} className="leading-tight text-emerald-400/90">
                    {log}
                  </div>
                ))
              ) : (
                <div className="text-slate-600 italic">No logs yet. Click Start Slow Scrape to fetch fresh Limitless data.</div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
