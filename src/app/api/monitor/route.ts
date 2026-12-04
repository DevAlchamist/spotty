import { NextResponse } from 'next/server';
import { getCurrentUser } from '@/lib/userSession';
import { runMonitorCycleForUser } from '@/services/monitorRunner';

export async function POST() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        {
          success: false,
          error: 'No authenticated user session found.',
        },
        { status: 401 }
      );
    }

    const result = await runMonitorCycleForUser({
      id: user.id,
      city: user.city,
      lat: user.lat,
      lng: user.lng,
    });

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      activeTrackersChecked: result.activeTrackersChecked,
      alertsTriggered: result.alertsTriggered,
      details: result.details,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Monitoring scheduler execution failed' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
