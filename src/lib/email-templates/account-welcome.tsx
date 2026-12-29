import React from 'react';
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';
import { EmailBrandFooter } from './brand-footer';
import { ACCOUNT_WELCOME_BODY, ACCOUNT_WELCOME_TITLE } from '../membership-message-content';
import type { TemplateEntry } from './registry';

export const Email = ({ name }: { name?: string }) => <Html lang="en"><Head/><Preview>Your SmartyGym account is ready</Preview><Body style={{backgroundColor:'#ffffff',fontFamily:'Arial,Helvetica,sans-serif',margin:0}}><Container style={{maxWidth:620,padding:'24px'}}><Section style={{borderTop:'5px solid #29B6D2',padding:'24px 0'}}><Text style={{color:'#149bbb',fontSize:22,fontWeight:800}}>SMARTYGYM</Text><Heading style={{color:'#0f172a',fontSize:28}}>{ACCOUNT_WELCOME_TITLE}</Heading><Text style={{color:'#334155',fontSize:16}}>{name ? `Hi ${name},` : 'Hi there,'}</Text>{ACCOUNT_WELCOME_BODY.split('\n\n').slice(0,-1).map((p,i)=><Text key={i} style={{color:'#334155',fontSize:16,lineHeight:'26px'}}>{p}</Text>)}<Button href="https://smartygym.com/pricing" style={{backgroundColor:'#29B6D2',color:'#111111',padding:'14px 24px',borderRadius:8,fontWeight:700}}>Explore Premium memberships</Button></Section><EmailBrandFooter/></Container></Body></Html>;
export const template = {component:Email,subject:ACCOUNT_WELCOME_TITLE,displayName:'New account welcome',previewData:{name:'Haris'}} satisfies TemplateEntry;
