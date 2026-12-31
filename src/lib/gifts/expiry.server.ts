import React from 'react';
import { render } from '@react-email/render';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getEmailUnsubscribe } from '@lovable.dev/email-js';
import { GiftExpiryEmail } from '../email-templates/gift-expiry';
import { notifyOnce } from '../billing-notify.server';
import { deliverGiftExpiryChannels, giftExpiryContent, giftExpiryStage, type GiftExpiryStage } from './expiry';
import type { CronJobConfig } from '../cron/jobs.server';

export async function runGiftExpiryNotices(db:SupabaseClient, config:CronJobConfig) {
  if (!config.enabled) return {status:'skipped' as const,changed:false,summary:'Smarty Gift ending notices are switched off.',failures:[]};
  const {data:claimed,error}=await db.rpc('claim_gift_expiry_notices');
  if(error) throw new Error(error.message);
  let inboxes=0,emails=0,skipped=0;
  const failures:string[]=[];
  for(const item of (claimed??[]) as {gift_id:string;stage:GiftExpiryStage}[]) {
    const where=()=>db.from('gift_expiry_sends').update({lease_until:null}).eq('gift_id',item.gift_id).eq('stage',item.stage);
    try {
      const {data:gift,error:gErr}=await db.from('smarty_gifts').select('recipient_id,recipient_name,recipient_email,premium_ends_at,status,reminders_stopped,claim_token').eq('id',item.gift_id).single();
      if(gErr) throw new Error(gErr.message);
      if(!gift?.recipient_id || !gift.premium_ends_at) throw new Error('Gift recipient or end date is missing');
      const {data:sub,error:sErr}=await db.from('subscriptions').select('id').eq('user_id',gift.recipient_id).eq('environment','live').in('status',['active','trialing','past_due','paused','canceled']).or(`current_period_end.is.null,current_period_end.gt.${new Date().toISOString()}`).limit(1).maybeSingle();
      if(sErr) throw new Error(sErr.message);
      const {data:admin,error:aErr}=await db.from('user_roles').select('user_id').eq('user_id',gift.recipient_id).eq('role','admin').maybeSingle();
      if(aErr) throw new Error(aErr.message);
      if(gift.status!=='claimed'||sub||admin||giftExpiryStage(gift.premium_ends_at,Date.now())!==item.stage) {skipped++;continue;}
      const {data:saved,error:dErr}=await db.from('gift_expiry_sends').select('email_done_at,inbox_done_at').eq('gift_id',item.gift_id).eq('stage',item.stage).single();
      if(dErr||!saved) throw new Error(dErr?.message||'Delivery record missing');
      const key=`gift-expiry:${item.gift_id}:${item.stage}`;
      const content=giftExpiryContent(item.stage,gift.premium_ends_at);
      const mark=async(channel:'email'|'inbox')=>{
        const {error}=await db.from('gift_expiry_sends').update({[`${channel}_done_at`]:new Date().toISOString()}).eq('gift_id',item.gift_id).eq('stage',item.stage);
        if(error) throw new Error(error.message);
      };
      const errors=await deliverGiftExpiryChannels(saved,{
        inbox:async()=>{
          const inserted=await notifyOnce(db,{userId:gift.recipient_id,kind:'gift_expiry',title:content.title,body:content.body,dedupeKey:key});
          await mark('inbox');
          if(inserted) {inboxes++;const {sendPushToUsers}=await import('../push-notify.server');try{await sendPushToUsers(db,[gift.recipient_id],{title:content.title,body:content.body,path:'/pricing',tag:key});}catch(e){console.error('[gift-expiry] push failed',e);}}
        },
        email:async()=>{
          if(gift.reminders_stopped) {await mark('email');skipped++;return;}
          const apiKey=process.env['LOVABLE_API_KEY'],resendKey=process.env['RESEND_API_KEY'];
          if(!apiKey||!resendKey) throw new Error('Gift reminder email service is not configured');
          const preference=await getEmailUnsubscribe({recipient:gift.recipient_email,domain:'notify.smartygym.com'},{apiKey});
          if(!preference.subscribed) {await mark('email');skipped++;return;}
          // Membership invitations are promotional: use the existing Resend sender, not action-only app emails.
          const element=React.createElement(GiftExpiryEmail,{name:gift.recipient_name,stage:item.stage,endsAt:gift.premium_ends_at,stopUrl:`https://smartygym.com/claim-gift?token=${gift.claim_token}&stop=true`});
          const html=await render(element),text=await render(element,{plainText:true});
          const response=await fetch('https://connector-gateway.lovable.dev/resend/emails',{method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${apiKey}`,'X-Connection-Api-Key':resendKey,'Idempotency-Key':key},body:JSON.stringify({from:'SMARTYGYM <no-reply@smartygym.com>',to:[gift.recipient_email],subject:content.title,html,text})});
          if(!response.ok) throw new Error(`Gift reminder email rejected (${response.status})`);
          const result=await response.json() as {id?:string};
          if(!result.id) throw new Error('Gift reminder email was not accepted');
          await mark('email');emails++;
        },
      });
      failures.push(...errors.map(e=>`${item.gift_id}:${item.stage}:${e}`));
    } catch(e) {failures.push(`${item.gift_id}: ${e instanceof Error?e.message:'Gift notice failed'}`);}
    finally {const {error}=await where();if(error) failures.push(`Gift notice lease: ${error.message}`);}
  }
  return {status:failures.length?'failed' as const:'ok' as const,changed:inboxes+emails>0,summary:`${inboxes} inbox notice(s), ${emails} email(s) accepted, ${skipped} skipped, ${failures.length} failure(s).`,failures};
}