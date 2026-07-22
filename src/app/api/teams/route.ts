import { NextResponse } from 'next/server';
import { getCacheData } from '@/lib/scraper';

export async function GET() {
  try {
    const data = getCacheData();
    return NextResponse.json(data);
  } catch (error: any) {
    return NextResponse.json(
      { error: error.message || 'Failed to fetch team data' },
      { status: 500 }
    );
  }
}
