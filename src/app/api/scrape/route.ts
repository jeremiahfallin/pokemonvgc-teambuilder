import { NextResponse } from 'next/server';
import { getScraperStatus, runBackgroundScrape, stopScraper } from '@/lib/scraper';

export async function GET() {
  const status = getScraperStatus();
  return NextResponse.json(status);
}

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const action = body.action || 'start';
    const delayMs = typeof body.delayMs === 'number' ? body.delayMs : 1500;
    const maxTournaments = typeof body.maxTournaments === 'number' ? body.maxTournaments : 15;

    if (action === 'stop') {
      stopScraper();
      return NextResponse.json({ message: 'Scraper stopped' });
    }

    const currentStatus = getScraperStatus();
    if (currentStatus.isRunning) {
      return NextResponse.json({ message: 'Scraper is already running' }, { status: 400 });
    }

    // Trigger background scrape without blocking HTTP response
    runBackgroundScrape(delayMs, maxTournaments).catch(err => {
      console.error('Background scrape error:', err);
    });

    return NextResponse.json({ message: 'Scraper started successfully', status: getScraperStatus() });
  } catch (error: any) {
    return NextResponse.json({ error: error.message || 'Scraper command failed' }, { status: 500 });
  }
}
