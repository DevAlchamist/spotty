import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';
import { getAllProviders } from '@/providers';

export async function GET() {
  try {
    const user = await getCurrentUser();
    const dbProviders = user
      ? await prisma.connectedProvider.findMany({ where: { userId: user.id } })
      : [];

    const providers = getAllProviders();
    const liveStatuses = await Promise.all(
      providers.map(async (p) => {
        const pingResult = await p.healthCheck();
        const existing = dbProviders.find((dbp) => dbp.platform === p.platform);

        return {
          id: existing?.id || `prov_${p.platform.toLowerCase()}`,
          platform: p.platform,
          displayName: p.displayName,
          status: pingResult.success ? 'connected' : pingResult.status === 'blocked_waf' ? 'restricted' : pingResult.status === 'auth_required' ? 'standby' : 'error',
          requiresAuth: p.requiresAuth,
          supportsLiveSeatMaps: p.supportsLiveSeatMaps,
          pingMs: pingResult.data?.pingMs || 0,
          pingStatus: pingResult.status,
          error: pingResult.error,
          lastSyncTime: existing?.lastSyncTime || new Date().toISOString(),
          scoutFrequency: existing?.scoutFrequency || 'Every 30s',
          coverageStatus: existing?.coverageStatus || 'National Network',
          disclaimer: existing?.disclaimer || 'Direct deep-link integration.',
        };
      })
    );

    return NextResponse.json({
      success: true,
      data: liveStatuses,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to check providers' },
      { status: 500 }
    );
  }
}
