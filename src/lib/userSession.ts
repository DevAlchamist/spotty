import { cookies } from 'next/headers';
import { prisma } from './prisma';

export const SESSION_COOKIE_NAME = 'tr_session_uid';
export const DEFAULT_USER_ID = 'usr_alexei_01';

export async function getCurrentUser() {
  try {
    const cookieStore = cookies();
    const uid = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!uid) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: uid },
      include: {
        seatPreference: true,
        favouriteCinemas: {
          orderBy: { priorityRank: 'asc' },
        },
        connectedProviders: true,
      },
    });

    return user;
  } catch {
    return null;
  }
}
