import type { SupabaseClient, User } from '@supabase/supabase-js';
import { ACCOUNT_WELCOME_START, ACCOUNT_WELCOME_BODY, ACCOUNT_WELCOME_TITLE, LIFETIME_CONFIRMATION_TITLE, lifetimeConfirmationBody } from './membership-message-content';
import { getCronConfig, recordRun } from './cron/jobs.server';
import { notifyOnce } from './billing-notify.server';

export function accountWelcomeEligible(user: Pick<User,'created_at'|'email_confirmed_at'|'app_metadata'>, now = Date.now()) {
  const age = now - new Date(user.created_at).getTime();
  return Boolean(user.email_confirmed_at) && Number.isFinite(age) && age >= 0 && new Date(user.created_at).getTime() >= ACCOUNT_WELCOME_START && !user.app_metadata['account_welcome_sent_at'];
}

/** One expected welcome per new verified account, never a blast to existing users. */
export async function sendAccountWelcome(db: SupabaseClient, user: User) {
  if (!user.email || !accountWelcomeEligible(user)) return;
  if (!(await getCronConfig(db,'account-welcome')).enabled) return;
  const name = String(user.user_metadata['full_name'] || user.user_metadata['name'] || '').trim();
  const key = `account-welcome:${user.id}`;
  // This welcome contains an upgrade invitation, so it uses the existing marketing sender,
  // never Lovable's action-only app-email service.
  const { sendAccountWelcomeEmail } = await import('./account-welcome-email.server');
  await sendAccountWelcomeEmail(user.email, name, key);
  await notifyOnce(db,{userId:user.id,kind:'account_welcome',title:ACCOUNT_WELCOME_TITLE,body:ACCOUNT_WELCOME_BODY,dedupeKey:key});
  await markMetadata(db,user.id,'account_welcome_sent_at',new Date().toISOString());
  await recordRun(db,{jobKey:'account-welcome',status:'ok',changed:true,summary:'New verified account welcome sent.'});
}

export async function sendLifetimeConfirmation(db: SupabaseClient, input: {userId:string;paymentId:string;amountCents:number}) {
  if (!(await getCronConfig(db,'lifetime-confirmation')).enabled) return;
  const {data,error}=await db.auth.admin.getUserById(input.userId);
  if(error || !data.user) throw new Error(error?.message || 'Lifetime recipient not found');
  const user=data.user;
  if(user.app_metadata['lifetime_confirmation_payment_id']===input.paymentId) return;
  if(!user.email) throw new Error('Lifetime recipient email missing');
  const key=`lifetime-confirmation:${input.paymentId}`;
  const {sendTemplateEmail}=await import('./email-templates/send-email');
  await sendTemplateEmail('lifetime-confirmation',user.email,{templateData:{name:user.user_metadata['full_name'] || user.user_metadata['name'],amountCents:input.amountCents},idempotencyKey:key});
  await notifyOnce(db,{userId:user.id,kind:'lifetime_confirmation',title:LIFETIME_CONFIRMATION_TITLE,body:lifetimeConfirmationBody(input.amountCents),dedupeKey:key});
  await markMetadata(db,user.id,'lifetime_confirmation_payment_id',input.paymentId);
  await recordRun(db,{jobKey:'lifetime-confirmation',status:'ok',changed:true,summary:'Lifetime purchase confirmation sent.'});
}
async function markMetadata(db:SupabaseClient,id:string,key:string,value:string) {
  const {data,error}=await db.auth.admin.getUserById(id);
  if(error || !data.user) throw new Error(error?.message || 'Account not found');
  const {error:updateError}=await db.auth.admin.updateUserById(id,{app_metadata:{...data.user.app_metadata,[key]:value}});
  if(updateError) throw new Error(updateError.message);
}
