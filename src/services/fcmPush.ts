import crypto from 'node:crypto';
import { prisma } from '@/lib/prisma';

interface ServiceAccount {
  project_id: string;
  private_key: string;
  client_email: string;
}

interface PushPayload {
  userId: string;
  alertId: string;
  type: string;
  title: string;
  body: string;
  movieId: string;
  cinemaId: string;
  deepLinkUrl: string;
  priority?: 'HIGH' | 'MEDIUM' | 'URGENT';
}

let cachedAccessToken: { token: string; expiresAt: number } | null = null;

function parseServiceAccount(): ServiceAccount | null {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.project_id && parsed?.private_key && parsed?.client_email) {
      return {
        project_id: parsed.project_id,
        private_key: String(parsed.private_key).replace(/\\n/g, '\n'),
        client_email: parsed.client_email,
      };
    }
  } catch (err) {
    console.warn('Invalid FIREBASE_SERVICE_ACCOUNT_JSON:', err);
  }
  return null;
}

async function getFcmAccessToken(sa: ServiceAccount): Promise<string | null> {
  if (cachedAccessToken && Date.now() < cachedAccessToken.expiresAt - 60_000) {
    return cachedAccessToken.token;
  }

  const iat = Math.floor(Date.now() / 1000);
  const exp = iat + 3600;
  const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
  const claim = Buffer.from(
    JSON.stringify({
      iss: sa.client_email,
      scope: 'https://www.googleapis.com/auth/firebase.messaging',
      aud: 'https://oauth2.googleapis.com/token',
      exp,
      iat,
    })
  ).toString('base64url');

  const sign = crypto.createSign('RSA-SHA256');
  sign.update(`${header}.${claim}`);
  sign.end();
  const signature = sign.sign(sa.private_key, 'base64url');
  const assertion = `${header}.${claim}.${signature}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    return null;
  }

  const data = await tokenRes.json();
  if (!data?.access_token) return null;

  cachedAccessToken = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };
  return cachedAccessToken.token;
}

export class FcmPushService {
  static async sendAlertToUserDevices(payload: PushPayload): Promise<{ sent: number; skippedReason?: string }> {
    const sa = parseServiceAccount();
    if (!sa) {
      return { sent: 0, skippedReason: 'FIREBASE_SERVICE_ACCOUNT_JSON not configured' };
    }

    const tokens = await prisma.devicePushToken.findMany({
      where: { userId: payload.userId },
      select: { id: true, token: true },
    });

    if (tokens.length === 0) {
      return { sent: 0, skippedReason: 'No registered mobile push tokens for user' };
    }

    const accessToken = await getFcmAccessToken(sa);
    if (!accessToken) {
      return { sent: 0, skippedReason: 'Failed to acquire Google OAuth2 FCM token' };
    }

    const endpoint = `https://fcm.googleapis.com/v1/projects/${sa.project_id}/messages:send`;
    let sent = 0;

    await Promise.all(
      tokens.map(async (device) => {
        try {
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              message: {
                token: device.token,
                notification: {
                  title: payload.title,
                  body: payload.body,
                },
                data: {
                  alertId: payload.alertId,
                  type: payload.type,
                  movieId: payload.movieId,
                  cinemaId: payload.cinemaId,
                  deepLinkUrl: payload.deepLinkUrl,
                },
                android: {
                  priority: 'HIGH',
                  notification: {
                    channel_id: 'spotty_alerts',
                    sound: 'default',
                    color: '#C6FF3D',
                  },
                },
              },
            }),
          });

          if (res.ok) {
            sent++;
          } else if (res.status === 404 || res.status === 400) {
            const errBody = await res.text().catch(() => '');
            if (errBody.includes('UNREGISTERED') || errBody.includes('INVALID_ARGUMENT')) {
              await prisma.devicePushToken.delete({ where: { id: device.id } }).catch(() => {});
            }
          }
        } catch (err) {
          console.warn('FCM send error for device token:', err);
        }
      })
    );

    return { sent };
  }
}
