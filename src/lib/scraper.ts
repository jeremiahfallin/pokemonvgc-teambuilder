import fs from 'fs';
import path from 'path';
import { CacheData, ScraperStatus, TournamentMeta, VGCTeam } from './types';

const DATA_FILE_PATH = path.join(process.cwd(), 'data', 'vgc_teams_cache.json');

// Global in-memory status for live scraper tracking
let currentStatus: ScraperStatus = {
  isRunning: false,
  progress: 0,
  total: 0,
  currentTournamentName: null,
  delayMs: 1500,
  teamsFound: 0,
  error: null,
  logs: ['Scraper ready.']
};

let abortController: AbortController | null = null;

export function getCacheData(): CacheData {
  try {
    if (fs.existsSync(DATA_FILE_PATH)) {
      const raw = fs.readFileSync(DATA_FILE_PATH, 'utf-8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Error reading cache data file:', err);
  }
  return {
    lastUpdated: new Date().toISOString(),
    tournamentsScraped: 0,
    totalTeams: 0,
    tournaments: [],
    teams: []
  };
}

export function saveCacheData(data: CacheData): void {
  try {
    const dir = path.dirname(DATA_FILE_PATH);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    fs.writeFileSync(DATA_FILE_PATH, JSON.stringify(data, null, 2), 'utf-8');
  } catch (err) {
    console.error('Error saving cache data file:', err);
  }
}

export function getScraperStatus(): ScraperStatus {
  return { ...currentStatus };
}

export function stopScraper(): void {
  if (abortController) {
    abortController.abort();
    abortController = null;
  }
  currentStatus.isRunning = false;
  currentStatus.currentTournamentName = null;
  currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Scraper stopped by user.`);
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) return reject(new Error('Aborted'));
    const timer = setTimeout(() => resolve(), ms);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(new Error('Aborted'));
    });
  });
}

export async function runBackgroundScrape(delayMs: number = 1500, maxTournaments: number = 15): Promise<void> {
  if (currentStatus.isRunning) {
    return;
  }

  abortController = new AbortController();
  const signal = abortController.signal;

  currentStatus = {
    isRunning: true,
    progress: 0,
    total: 0,
    currentTournamentName: 'Fetching tournament list...',
    delayMs,
    teamsFound: 0,
    error: null,
    logs: [`[${new Date().toLocaleTimeString()}] Starting slow rate-limited VGC scrape (delay: ${delayMs}ms)...`]
  };

  try {
    const tourneyRes = await fetch('https://play.limitlesstcg.com/api/tournaments?game=VGC', { signal });
    if (!tourneyRes.ok) {
      throw new Error(`Limitless API Error: ${tourneyRes.statusText}`);
    }

    const allTournaments: any[] = await tourneyRes.json();
    const validTournaments = allTournaments.filter((t: any) => t.players && t.players >= 4).slice(0, maxTournaments);

    currentStatus.total = validTournaments.length;
    currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Found ${validTournaments.length} VGC tournaments to inspect.`);

    const cache = getCacheData();
    const existingTourneyIds = new Set(cache.tournaments.map(t => t.id));
    const teamsMap = new Map<string, VGCTeam>();

    // Load existing teams into map to prevent duplication
    for (const t of cache.teams) {
      teamsMap.set(t.id, t);
    }

    const updatedTourneyMetaMap = new Map<string, TournamentMeta>();
    for (const tm of cache.tournaments) {
      updatedTourneyMetaMap.set(tm.id, tm);
    }

    for (let i = 0; i < validTournaments.length; i++) {
      if (signal.aborted) break;

      const tourney = validTournaments[i];
      currentStatus.progress = i + 1;
      currentStatus.currentTournamentName = `${tourney.name} (${tourney.players} players)`;
      currentStatus.logs.unshift(
        `[${new Date().toLocaleTimeString()}] [${i + 1}/${validTournaments.length}] Requesting standings for: ${tourney.name}...`
      );

      // Enforce slow delay to respect unlisted rate limits
      await sleep(delayMs, signal);

      try {
        const standingsRes = await fetch(`https://play.limitlesstcg.com/api/tournaments/${tourney.id}/standings`, { signal });
        if (!standingsRes.ok) {
          currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Skipping ${tourney.id}: HTTP ${standingsRes.status}`);
          continue;
        }

        const standings: any[] = await standingsRes.json();
        let newTeamsCount = 0;

        for (const entry of standings) {
          if (entry.decklist && Array.isArray(entry.decklist) && entry.decklist.length > 0) {
            const teamId = `${tourney.id}-${entry.player || entry.name}`;
            const vgcTeam: VGCTeam = {
              id: teamId,
              tournamentId: tourney.id,
              tournamentName: tourney.name,
              tournamentDate: tourney.date,
              format: tourney.format || 'VGC',
              playerCount: tourney.players,
              organizerId: tourney.organizerId,
              player: entry.name || entry.player || 'Anonymous',
              country: entry.country || null,
              placing: entry.placing,
              record: entry.record || { wins: 0, losses: 0, ties: 0 },
              decklist: entry.decklist.map((p: any) => ({
                id: p.id || p.name.toLowerCase().replace(/[^a-z0-9]/g, '-'),
                name: p.name,
                item: p.item || null,
                ability: p.ability || null,
                attacks: p.attacks || [],
                nature: p.nature || null,
                tera: p.tera || null
              }))
            };
            teamsMap.set(teamId, vgcTeam);
            newTeamsCount++;
          }
        }

        currentStatus.teamsFound += newTeamsCount;
        updatedTourneyMetaMap.set(tourney.id, {
          id: tourney.id,
          name: tourney.name,
          date: tourney.date,
          format: tourney.format,
          players: tourney.players,
          teamsCount: newTeamsCount,
          scrapedAt: new Date().toISOString()
        });

        // Save progress to file incrementally
        const updatedCache: CacheData = {
          lastUpdated: new Date().toISOString(),
          tournamentsScraped: updatedTourneyMetaMap.size,
          totalTeams: teamsMap.size,
          tournaments: Array.from(updatedTourneyMetaMap.values()),
          teams: Array.from(teamsMap.values())
        };
        saveCacheData(updatedCache);

      } catch (err: any) {
        if (err.name === 'AbortError' || err.message === 'Aborted') throw err;
        currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Error on ${tourney.name}: ${err.message}`);
      }
    }

    currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Scrape completed! Total teams cached: ${teamsMap.size}.`);
  } catch (err: any) {
    if (err.message === 'Aborted') {
      currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Scraper process aborted.`);
    } else {
      currentStatus.error = err.message;
      currentStatus.logs.unshift(`[${new Date().toLocaleTimeString()}] Scraper Error: ${err.message}`);
    }
  } finally {
    currentStatus.isRunning = false;
    currentStatus.currentTournamentName = null;
    abortController = null;
  }
}
