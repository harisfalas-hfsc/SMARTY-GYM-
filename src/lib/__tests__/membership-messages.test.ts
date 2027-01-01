import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { SupabaseClient, User } from '@supabase/supabase-js';
const mocks=vi.hoisted(()=>({send:vi.fn(),welcome:vi.fn(),notify:vi.fn(),run:vi.fn(),enabled:true}));
vi.mock('../cron/jobs.server',()=>({getCronConfig:async()=>({enabled:mocks.enabled}),recordRun:mocks.run}));
vi.mock('../billing-notify.server',()=>({notifyOnce:mocks.notify}));
vi.mock('../email-templates/send-email',()=>({sendTemplateEmail:mocks.send}));
vi.mock('../account-welcome-email.server',()=>({sendAccountWelcomeEmail:mocks.welcome}));
import { accountWelcomeEligible,sendAccountWelcome,sendLifetimeConfirmation } from '../membership-messages.server';
import { ACCOUNT_WELCOME_START } from '../membership-message-content';
const now=Date.now();
const makeUser=()=>({aud:'authenticated',id:'member-id',email:'example@example.com',created_at:new Date(now-60000).toISOString(),email_confirmed_at:new Date(now).toISOString(),app_metadata:{},user_metadata:{name:'Member'}} as User);
function db(user:User){return {auth:{admin:{getUserById:async()=>({data:{user}}),updateUserById:async(_id:string,patch:{app_metadata:User['app_metadata']})=>{user.app_metadata=patch.app_metadata;return {error:null};}}}} as unknown as SupabaseClient;}
beforeEach(()=>{vi.clearAllMocks();mocks.enabled=true;mocks.send.mockResolvedValue({sent:true});mocks.welcome.mockResolvedValue(undefined);mocks.notify.mockResolvedValue(true);});
describe('account welcome',()=>{
 it('still welcomes a new account after delayed email verification',()=>{const u=makeUser();expect(accountWelcomeEligible(u,now+7*86400000)).toBe(true);});
 it('only welcomes a new verified account',()=>{const u=makeUser();expect(accountWelcomeEligible(u,now)).toBe(true);expect(accountWelcomeEligible({...u,email_confirmed_at:undefined},now)).toBe(false);expect(accountWelcomeEligible({...u,created_at:new Date(ACCOUNT_WELCOME_START-1).toISOString()},now)).toBe(false);});
 it('sends once and does not repeat on sign-in',async()=>{const u=makeUser(),d=db(u);await sendAccountWelcome(d,u);await sendAccountWelcome(d,u);expect(mocks.welcome).toHaveBeenCalledTimes(1);expect(mocks.notify).toHaveBeenCalledTimes(1);});
 it('respects the administrator switch',async()=>{mocks.enabled=false;await sendAccountWelcome(db(makeUser()),makeUser());expect(mocks.welcome).not.toHaveBeenCalled();});
 it('leaves a failed send retryable',async()=>{const u=makeUser(),d=db(u);mocks.welcome.mockRejectedValueOnce(new Error('email failed'));await expect(sendAccountWelcome(d,u)).rejects.toThrow('email failed');expect(u.app_metadata['account_welcome_sent_at']).toBeUndefined();await sendAccountWelcome(d,u);expect(mocks.welcome).toHaveBeenCalledTimes(2);});
});
describe('Lifetime confirmation',()=>{
 it('confirms an upgrade even after the Premium welcome and deduplicates payment retries',async()=>{const u=makeUser();u.app_metadata['premium_welcome_sent_at']='earlier';const d=db(u),input={userId:u.id,paymentId:'pi-paid',amountCents:11999};await sendLifetimeConfirmation(d,input);await sendLifetimeConfirmation(d,input);expect(mocks.send).toHaveBeenCalledTimes(1);expect(mocks.send).toHaveBeenCalledWith('lifetime-confirmation',u.email,expect.objectContaining({templateData:expect.objectContaining({amountCents:11999}),idempotencyKey:'lifetime-confirmation:pi-paid'}));expect(mocks.notify).toHaveBeenCalledTimes(1);});
 it('respects the administrator switch',async()=>{mocks.enabled=false;await sendLifetimeConfirmation(db(makeUser()),{userId:'member-id',paymentId:'pi-paid',amountCents:11999});expect(mocks.send).not.toHaveBeenCalled();});
 it('retries email failure without recording completion',async()=>{const u=makeUser(),d=db(u),input={userId:u.id,paymentId:'pi-paid',amountCents:11999};mocks.send.mockRejectedValueOnce(new Error('email failed'));await expect(sendLifetimeConfirmation(d,input)).rejects.toThrow('email failed');expect(u.app_metadata['lifetime_confirmation_payment_id']).toBeUndefined();await sendLifetimeConfirmation(d,input);expect(mocks.send).toHaveBeenCalledTimes(2);});
});
