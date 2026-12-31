import React from 'react';
import { Body, Button, Container, Head, Heading, Html, Link, Preview, Section, Text } from '@react-email/components';
import { EmailBrandFooter } from './brand-footer';
import { giftExpiryContent, type GiftExpiryStage } from '../gifts/expiry';
import type { TemplateEntry } from './registry';

export function GiftExpiryEmail({name='there',stage='ending',endsAt='2027-01-30T09:00:00Z',stopUrl}: {name?:string;stage?:GiftExpiryStage;endsAt?:string;stopUrl?:string}) {
  const content = giftExpiryContent(stage,endsAt);
  return <Html lang="en"><Head/><Preview>{content.title}</Preview><Body style={{backgroundColor:'#ffffff',fontFamily:'Arial,Helvetica,sans-serif',margin:0}}><Container style={{maxWidth:620,padding:'24px'}}><Section style={{borderTop:'5px solid #29B6D2',padding:'24px 0'}}><Text style={{color:'#149bbb',fontSize:22,fontWeight:800}}>SMARTYGYM</Text><Heading style={{color:'#0f172a',fontSize:28}}>{content.title}</Heading><Text style={{color:'#334155',fontSize:16}}>Hi {name},</Text>{content.body.split('\n\n').slice(0,-1).map((paragraph,index)=><Text key={index} style={{color:'#334155',fontSize:16,lineHeight:'26px'}}>{paragraph}</Text>)}<Button href="https://smartygym.com/pricing" style={{backgroundColor:'#29B6D2',color:'#111111',padding:'14px 24px',borderRadius:8,fontWeight:700}}>Explore Premium memberships</Button>{stopUrl && <Text style={{fontSize:12,color:'#64748b'}}><Link href={stopUrl}>Stop gift reminder emails</Link></Text>}</Section><EmailBrandFooter/></Container></Body></Html>;
}
export const template = {component:GiftExpiryEmail,subject:(data:Record<string,any>)=>data['stage']==='ended'?'Your Smarty Gift has ended':'Your Smarty Gift is coming to an end',displayName:'Smarty Gift ending and ended',previewData:{name:'Alex',stage:'ending',endsAt:'2027-01-30T09:00:00Z'}} satisfies TemplateEntry;