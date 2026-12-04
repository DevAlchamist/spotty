import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';

export async function POST(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required to register push token.' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const token = String(body.token || '').trim();
    const platform = String(body.platform || 'android').trim().toLowerCase();
    const deviceName = body.deviceName ? String(body.deviceName).slice(0, 120) : undefined;

    if (!token || token.length < 16) {
      return NextResponse.json({ success: false, error: 'Valid push token required.' }, { status: 400 });
    }

    const record = await prisma.devicePushToken.upsert({
      where: { token },
      update: {
        userId: user.id,
        platform,
        deviceName,
      },
      create: {
        userId: user.id,
        token,
        platform,
        deviceName,
      },
    });

    return NextResponse.json({ success: true, data: { id: record.id, platform: record.platform } });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to register push token' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Authentication required.' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const token = searchParams.get('token');
    if (token) {
      await prisma.devicePushToken.deleteMany({ where: { token, userId: user.id } });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to remove push token' },
      { status: 500 }
    );
  }
}
