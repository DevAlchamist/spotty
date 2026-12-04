import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { runMonitorCycleForUser } from '@/services/monitorRunner';

export async function GET(request: Request) {
  try {
    const expectedSecret = process.env.CRON_SECRET?.trim();
    if (expectedSecret) {
      const authHeader = request.headers.get('authorization') || '';
      if (authHeader !== `Bearer ${expectedSecret}`) {
        return NextResponse.json({ success: false, error: 'Unauthorized cron trigger' }, { status: 401 });
      }
    }

    const activeWatchlists = await prisma.watchlist.findMany({
      where: { isPaused: false },
      distinct: ['userId'],
      select: {
        user: {
          select: {
            id: true,
            city: true,
            lat: true,
            lng: true,
          },
        },
      },
    });

    const userSummaries = [];
    let totalAlertsTriggered = 0;

    for (const entry of activeWatchlists) {
      if (!entry.user) continue;
      const result = await runMonitorCycleForUser(entry.user);
      totalAlertsTriggered += result.alertsTriggered;
      userSummaries.push({
        userId: entry.user.id,
        trackersChecked: result.activeTrackersChecked,
        alertsTriggered: result.alertsTriggered,
      });
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      usersScanned: userSummaries.length,
      totalAlertsTriggered,
      summaries: userSummaries,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Cron background monitor failed' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
