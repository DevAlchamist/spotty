'use client';

import { BookingAlert } from '@/types';

let initialized = false;
let latestPushToken: string | null = null;

export interface MobileBridgeCallbacks {
  onAlertRefreshNeeded?: () => void;
  onNotificationOpenMovie?: (movieId: string) => void;
  onHardwareBack?: () => boolean; // return true if handled inside UI
}

export async function isCapacitorNative(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  try {
    const { Capacitor } = await import('@capacitor/core');
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export async function syncPushTokenWithServer(): Promise<void> {
  if (!latestPushToken) return;
  try {
    await fetch('/api/notifications/register-token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        token: latestPushToken,
        platform: 'android',
        deviceName: typeof navigator !== 'undefined' ? navigator.userAgent.slice(0, 80) : 'Android',
      }),
    });
  } catch {
    // non-fatal when user isn't signed in yet
  }
}

export async function initMobileBridge(callbacks: MobileBridgeCallbacks): Promise<void> {
  if (initialized || typeof window === 'undefined') return;
  const native = await isCapacitorNative();
  if (!native) return;

  initialized = true;

  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({ style: Style.Dark });
    await StatusBar.setBackgroundColor({ color: '#0B0C0F' });
  } catch {}

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    await LocalNotifications.createChannel({
      id: 'spotty_alerts',
      name: 'Spotty Seat & Booking Radar',
      description: 'Priority theater openings, cancellation seat drops, and new theater alerts.',
      importance: 5,
      visibility: 1,
      vibration: true,
    });
    await LocalNotifications.requestPermissions();
  } catch {}

  try {
    const { PushNotifications } = await import('@capacitor/push-notifications');
    const perm = await PushNotifications.checkPermissions();
    if (perm.receive === 'prompt' || perm.receive === 'prompt-with-rationale') {
      await PushNotifications.requestPermissions();
    }

    await PushNotifications.createChannel({
      id: 'spotty_alerts',
      name: 'Spotty Seat & Booking Radar',
      description: 'Real-time booking & seat alerts',
      importance: 5,
      visibility: 1,
      vibration: true,
    });

    await PushNotifications.addListener('registration', async (tokenData) => {
      latestPushToken = tokenData.value;
      await syncPushTokenWithServer();
    });

    await PushNotifications.addListener('pushNotificationReceived', () => {
      callbacks.onAlertRefreshNeeded?.();
    });

    await PushNotifications.addListener('pushNotificationActionPerformed', (action) => {
      const movieId = action.notification?.data?.movieId;
      if (typeof movieId === 'string' && movieId) {
        callbacks.onNotificationOpenMovie?.(movieId);
      }
      callbacks.onAlertRefreshNeeded?.();
    });

    await PushNotifications.register();
  } catch {
    // Graceful fallback if Firebase google-services.json isn't configured yet in this test build
  }

  try {
    const { App } = await import('@capacitor/app');
    await App.addListener('backButton', ({ canGoBack }) => {
      const handled = callbacks.onHardwareBack?.();
      if (handled) return;
      if (canGoBack) {
        window.history.back();
      } else {
        App.minimizeApp();
      }
    });
  } catch {}
}

export async function dispatchNativeLocalNotification(alerts: BookingAlert[]): Promise<void> {
  if (alerts.length === 0) return;
  const native = await isCapacitorNative();
  if (!native) return;

  try {
    const { LocalNotifications } = await import('@capacitor/local-notifications');
    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    await LocalNotifications.schedule({
      notifications: alerts.slice(0, 2).map((alert, idx) => ({
        id: Math.floor(Date.now() % 1000000) + idx,
        title: alert.title,
        body: alert.description,
        channelId: 'spotty_alerts',
        extra: { movieId: alert.movieId, cinemaId: alert.cinemaId },
      })),
    });
  } catch {}
}

export async function triggerNativeHaptic(): Promise<void> {
  const native = await isCapacitorNative();
  if (!native) return;
  try {
    const { Haptics, ImpactStyle } = await import('@capacitor/haptics');
    await Haptics.impact({ style: ImpactStyle.Light });
  } catch {}
}
