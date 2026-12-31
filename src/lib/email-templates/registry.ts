import { template as accountWelcome } from './account-welcome'
import { template as lifetimeConfirmation } from './lifetime-confirmation'
import type { ComponentType } from 'react'
import { template as adminAlert } from './admin-alert'
import { template as cronReport } from './cron-report'
import { template as blogPublished } from './blog-published'
import { template as healthReport } from './health-report'
import { template as errorAlert } from './error-alert'
import { template as contactConfirmation } from './contact-confirmation'
import { template as contactNotification } from './contact-notification'
import { template as supportReply } from './support-reply'
import { template as workoutGenerationFailure } from './workout-generation-failure'
import { template as workoutDelayCustomer } from './workout-delay-customer'
import { template as workoutReadyCustomer } from './workout-ready-customer'
import { template as workoutReadyAdmin } from './workout-ready-admin'
import { template as paymentFailed } from './payment-failed'
import { template as membershipRenewal } from './membership-renewal'
import { template as premiumWelcome } from './premium-welcome'
import { template as userActivityReport } from './user-activity-report'
import { template as smartyGift } from './smarty-gift'
import { template as giftExpiry } from './gift-expiry'

export interface TemplateEntry {
  component: ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  /** Fixed recipient — overrides caller-provided recipientEmail when set. */
  to?: string
}

/**
 * Template registry — maps template names to their React Email components.
 */
export const TEMPLATES: Record<string, TemplateEntry> = {
  'account-welcome': accountWelcome,
  'lifetime-confirmation': lifetimeConfirmation,
  'smarty-gift': smartyGift,
  'gift-expiry': giftExpiry,
  'admin-alert': adminAlert,
  'contact-confirmation': contactConfirmation,
  'cron-report': cronReport,
  'blog-published': blogPublished,
  'health-report': healthReport,
  'error-alert': errorAlert,
  'contact-notification': contactNotification,
  'support-reply': supportReply,
  'workout-generation-failure': workoutGenerationFailure,
  'workout-delay-customer': workoutDelayCustomer,
  'workout-ready-customer': workoutReadyCustomer,
  'workout-ready-admin': workoutReadyAdmin,
  'payment-failed': paymentFailed,
  'membership-renewal': membershipRenewal,
  'premium-welcome': premiumWelcome,
  'user-activity-report': userActivityReport,
}
