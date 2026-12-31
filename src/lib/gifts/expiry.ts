import { planPriceLabel } from '../membership-plans';

export type GiftExpiryStage = 'ending' | 'ended';
const DAY = 86_400_000;

export function giftExpiryStage(endsAt: string | null, now: number): GiftExpiryStage | null {
  const end = endsAt ? Date.parse(endsAt) : NaN;
  if (!Number.isFinite(end)) return null;
  const left = end - now;
  if (left > 0 && left <= 3 * DAY) return 'ending';
  if (left <= 0 && left > -DAY) return 'ended';
  return null;
}

export function giftExpiryContent(stage: GiftExpiryStage, endsAt: string) {
  const date = new Date(endsAt).toLocaleDateString('en-GB', {day:'numeric', month:'long', year:'numeric', timeZone:'Europe/Nicosia'});
  const title = stage === 'ending' ? 'Your Smarty Gift is coming to an end' : 'Your Smarty Gift has ended';
  const body = stage === 'ending'
    ? `Your 30 days of Smarty Gift Premium end on ${date}. Enjoy the rest of your gift!`
    : `Your Smarty Gift Premium ended on ${date}. Thank you for training with SmartyGym.`;
  return {title, body: `${body}\n\nKeep training with Monthly ${planPriceLabel('monthly')}, Annual ${planPriceLabel('annual')} or Lifetime ${planPriceLabel('lifetime')}. Every membership includes the same full access. Lifetime includes all future workouts and updates, with no renewals.\n\nNothing is charged automatically. Your account, workouts and Logbook history stay saved. Choose a membership only if you want to continue.\n\nExplore memberships: https://smartygym.com/pricing`};
}

export function giftMembershipStatus(endsAt: string, now = Date.now()) {
  return Date.parse(endsAt) > now ? 'active' : 'expired';
}

export interface GiftExpiryDelivery { email_done_at: string | null; inbox_done_at: string | null }
export async function deliverGiftExpiryChannels(saved: GiftExpiryDelivery, actions: {email:()=>Promise<void>; inbox:()=>Promise<void>}) {
  const failures: string[] = [];
  // Each action saves its own completion; one channel's failure never blocks the other.
  for (const channel of ['inbox','email'] as const) {
    if (saved[channel === 'email' ? 'email_done_at' : 'inbox_done_at']) continue;
    try { await actions[channel](); } catch(e) { failures.push(`${channel}: ${e instanceof Error ? e.message : 'Delivery failed'}`); }
  }
  return failures;
}