import "server-only";

import { eq, sql } from "drizzle-orm";
import * as webpush from "web-push";

import { getDb } from "@/lib/db/client";
import { getServerEnv } from "@/lib/env";
import { pushSubscription, type PushSubscriptionRow } from "@/lib/db/schema";

export interface PushPayload {
  title: string;
  body: string;
  url: string;
}

let configured: boolean | null = null;

/** True when the three VAPID variables are set; the UI says so when they are not. */
export function pushConfigured(): boolean {
  if (configured !== null) return configured;
  const env = getServerEnv();
  configured = Boolean(env.VAPID_PUBLIC_KEY && env.VAPID_PRIVATE_KEY && env.VAPID_SUBJECT);
  if (configured) webpush.setVapidDetails(env.VAPID_SUBJECT!, env.VAPID_PUBLIC_KEY!, env.VAPID_PRIVATE_KEY!);
  return configured;
}

export function vapidPublicKey(): string | null {
  return pushConfigured() ? (getServerEnv().VAPID_PUBLIC_KEY ?? null) : null;
}

/**
 * Sends one payload to every device of a user. A gone endpoint (404/410) is
 * deleted; any other failure counts against the device, which is dropped after
 * five in a row. Returns how many devices accepted the push.
 */
export async function sendToUser(userId: string, payload: PushPayload): Promise<number> {
  if (!pushConfigured()) return 0;
  const db = getDb();
  const devices = await db.select().from(pushSubscription).where(eq(pushSubscription.userId, userId));
  let delivered = 0;
  await Promise.all(devices.map((device) => sendToDevice(device, payload).then((ok) => ok && delivered++)));
  return delivered;
}

async function sendToDevice(device: PushSubscriptionRow, payload: PushPayload): Promise<boolean> {
  const db = getDb();
  try {
    await webpush.sendNotification(
      { endpoint: device.endpoint, keys: { p256dh: device.p256dh, auth: device.auth } },
      JSON.stringify(payload),
      { TTL: 30 * 60, urgency: "normal" },
    );
    await db.update(pushSubscription).set({ lastSuccessAt: new Date(), failureCount: 0 }).where(eq(pushSubscription.id, device.id));
    return true;
  } catch (error) {
    const status = error instanceof webpush.WebPushError ? error.statusCode : 0;
    if (status === 404 || status === 410 || device.failureCount >= 4) {
      await db.delete(pushSubscription).where(eq(pushSubscription.id, device.id));
    } else {
      await db
        .update(pushSubscription)
        .set({ failureCount: sql`${pushSubscription.failureCount} + 1` })
        .where(eq(pushSubscription.id, device.id));
    }
    console.error(`push to ${device.id} failed`, status || (error instanceof Error ? error.message : error));
    return false;
  }
}
