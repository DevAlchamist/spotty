import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getCurrentUser } from '@/lib/userSession';

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: true, authenticated: false, data: [], unreadCount: 0 });
    }

    const alerts = await prisma.bookingAlert.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const formatted = alerts.map((a) => ({
      ...a,
      matchedSeats: a.matchedSeats ? JSON.parse(a.matchedSeats) : [],
    }));

    return NextResponse.json({
      success: true,
      authenticated: true,
      data: formatted,
      unreadCount: formatted.filter((a) => !a.isRead).length,
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch alerts' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const markAllRead = searchParams.get('markAllRead') === 'true';

    if (markAllRead) {
      await prisma.bookingAlert.updateMany({
        where: { userId: user.id },
        data: { isRead: true },
      });
      return NextResponse.json({ success: true, message: 'All alerts marked as read' });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Alert id is required' }, { status: 400 });
    }

    const updated = await prisma.bookingAlert.updateMany({
      where: { id, userId: user.id },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true, data: updated });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to update alert' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: 'Not authenticated' }, { status: 401 });
    }
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const clearAll = searchParams.get('clearAll') === 'true';

    if (clearAll) {
      await prisma.bookingAlert.deleteMany({
        where: { userId: user.id },
      });
      return NextResponse.json({ success: true, message: 'All alerts cleared' });
    }

    if (!id) {
      return NextResponse.json({ success: false, error: 'Alert id is required' }, { status: 400 });
    }

    await prisma.bookingAlert.deleteMany({
      where: { id, userId: user.id },
    });

    return NextResponse.json({ success: true, message: 'Alert deleted' });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to delete alert' },
      { status: 500 }
    );
  }
}
