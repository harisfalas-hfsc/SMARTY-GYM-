import { MEMBERSHIP_PLANS } from './membership-plans';

// Do not send a new welcome retrospectively to existing accounts.
export const ACCOUNT_WELCOME_START = Date.parse('2026-12-29T10:05:00Z');

export const MEMBER_FEATURES = [
  'Workout of the Day', 'Smarty Workouts', 'Create Your Own Workout', 'Shared Workouts',
  'Smarty Coach', 'Smarty Ritual', 'Smarty Check-ins', 'Logbook, progress and Weekly Insights',
  'Exercise Library', 'Smarty Tools', 'Smarty Community', 'SmartyGym Blog',
];
export const ACCOUNT_WELCOME_TITLE = 'Welcome to SmartyGym!';
export const ACCOUNT_WELCOME_BODY = `We are happy to welcome you to SmartyGym. Your account is ready, and we would love to see you as a Premium member.\n\nPremium gives you full access to ${MEMBER_FEATURES.join(', ')}. Train with professional structure and expert human design by Haris Falas.\n\nChoose Monthly at ${MEMBERSHIP_PLANS.monthly.price}/month or Annual at ${MEMBERSHIP_PLANS.annual.price}/year. For the best long-term value, choose Lifetime: ${MEMBERSHIP_PLANS.lifetime.price} paid once, no renewals, with all future workouts and updates included. All three memberships give you the same full access.\n\nExplore memberships at https://smartygym.com/pricing`;
export const LIFETIME_CONFIRMATION_TITLE = 'Your SmartyGym Lifetime membership is confirmed';
export function lifetimeConfirmationBody(amountCents = MEMBERSHIP_PLANS.lifetime.cents as number) {
  return `Thank you for choosing SmartyGym for life. Your Lifetime membership is active.\n\nPayment: €${(amountCents / 100).toFixed(2)}, paid once. No monthly fees. No annual fees. No renewals.\n\nEvery SmartyGym feature is included: ${MEMBER_FEATURES.join(', ')}. All future workouts and updates are included, with expert human design by Haris Falas.\n\nIf you had an active SmartyGym Monthly or Annual membership, its recurring payments have been stopped.\n\nStart exploring at https://smartygym.com/smarty-workouts`;
}
