import {beforeEach,describe,expect,it,vi} from 'vitest';
import type {SupabaseClient} from '@supabase/supabase-js';
import type {CronJobConfig} from '../../cron/jobs.server';
const mocks=vi.hoisted(()=>({notify:vi.fn(),push:vi.fn(),suppression:vi.fn()}));
vi.mock('../../billing-notify.server',()=>({notifyOnce:mocks.notify}));
vi.mock('../../push-notify.server',()=>({sendPushToUsers:mocks.push}));
vi.mock('@lovable.dev/email-js',()=>({getEmailUnsubscribe:mocks.suppression}));
import {runGiftExpiryNotices} from '../expiry.server';
const config={enabled:true} as CronJobConfig;
function fixture(){
  const state={gift:{recipient_id:'member',recipient_name:'Alex',recipient_email:'example@example.com',premium_ends_at:new Date(Date.now()+2*86400000).toISOString(),status:'claimed',reminders_stopped:false,claim_token:'test-token'},sub:null as null|{id:string},admin:null as null|{user_id:string},saved:{email_done_at:null as string|null,inbox_done_at:null as string|null},lease:null as string|null};
  const rpc=vi.fn(async()=>({data:[{gift_id:'gift',stage:'ending'}],error:null}));
  const db={rpc,from(table:string){let patch:Record<string,unknown>|null=null;const result=()=>{if(table==='gift_expiry_sends'&&patch){Object.assign(state.saved,patch);return {data:null,error:null};}return {data:table==='smarty_gifts'?state.gift:table==='subscriptions'?state.sub:table==='user_roles'?state.admin:state.saved,error:null};};
    const query:any={select:()=>query,eq:()=>query,in:()=>query,or:()=>query,limit:()=>query,update:(p:Record<string,unknown>)=>{patch=p;return query;},single:async()=>result(),maybeSingle:async()=>result(),then:(resolve:any)=>Promise.resolve(result()).then(resolve)};return query;}} as unknown as SupabaseClient;
  return {state,db,rpc};
}
beforeEach(()=>{vi.clearAllMocks();vi.stubEnv('LOVABLE_API_KEY','test');vi.stubEnv('RESEND_API_KEY','test');mocks.notify.mockResolvedValue(true);mocks.push.mockResolvedValue(undefined);mocks.suppression.mockResolvedValue({subscribed:true});vi.stubGlobal('fetch',vi.fn(async()=>new Response(JSON.stringify({id:'accepted'}),{status:200})));});
describe('gift expiry sender safety',()=>{
  it('off means no claims or delivery',async()=>{const f=fixture();expect((await runGiftExpiryNotices(f.db,{...config,enabled:false})).status).toBe('skipped');expect(f.rpc).not.toHaveBeenCalled();expect(mocks.notify).not.toHaveBeenCalled();});
  it.each(['monthly','annual','lifetime','complimentary'])('skips an already-active %s member',async()=>{const f=fixture();f.state.sub={id:'active'};await runGiftExpiryNotices(f.db,config);expect(mocks.notify).not.toHaveBeenCalled();expect(fetch).not.toHaveBeenCalled();});
  it('skips administrator and refunded gifts',async()=>{const f=fixture();f.state.admin={user_id:'member'};await runGiftExpiryNotices(f.db,config);f.state.admin=null;f.state.gift.status='refunded';await runGiftExpiryNotices(f.db,config);expect(mocks.notify).not.toHaveBeenCalled();expect(fetch).not.toHaveBeenCalled();});
  it('saves each channel independently and does not repeat on retry',async()=>{const f=fixture();vi.mocked(fetch).mockResolvedValueOnce(new Response('',{status:503}));const first=await runGiftExpiryNotices(f.db,config);expect(first.status).toBe('failed');expect(f.state.saved.inbox_done_at).not.toBeNull();expect(f.state.saved.email_done_at).toBeNull();await runGiftExpiryNotices(f.db,config);expect(mocks.notify).toHaveBeenCalledTimes(1);expect(fetch).toHaveBeenCalledTimes(2);expect(f.state.saved.email_done_at).not.toBeNull();await runGiftExpiryNotices(f.db,config);expect(fetch).toHaveBeenCalledTimes(2);expect(mocks.push).toHaveBeenCalledTimes(1);});
  it('respects suppression without blocking the inbox or retrying email',async()=>{const f=fixture();mocks.suppression.mockResolvedValue({subscribed:false});await runGiftExpiryNotices(f.db,config);expect(fetch).not.toHaveBeenCalled();expect(f.state.saved.email_done_at).not.toBeNull();expect(mocks.notify).toHaveBeenCalledTimes(1);});
  it('respects gift email opt-out',async()=>{const f=fixture();f.state.gift.reminders_stopped=true;await runGiftExpiryNotices(f.db,config);expect(fetch).not.toHaveBeenCalled();expect(mocks.suppression).not.toHaveBeenCalled();expect(f.state.saved.email_done_at).not.toBeNull();});
});