import React from 'react';
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from '@react-email/components';
import { EmailBrandFooter } from './brand-footer';
import { LIFETIME_CONFIRMATION_TITLE, lifetimeConfirmationBody } from '../membership-message-content';
import type { TemplateEntry } from './registry';

const Email = ({ name, amountCents }: { name?: string; amountCents?: number }) => <Html lang="en"><Head/><Preview>Paid once. Your Lifetime membership is active.</Preview><Body style={{backgroundColor:'#ffffff',fontFamily:'Arial,Helvetica,sans-serif',margin:0}}><Container style={{maxWidth:620,padding:'24px'}}><Section style={{borderTop:'5px solid #c9a03a',padding:'24px 0'}}><Text style={{color:'#149bbb',fontSize:22,fontWeight:800}}>SMARTYGYM</Text><Heading style={{color:'#0f172a',fontSize:28}}>{LIFETIME_CONFIRMATION_TITLE}</Heading><Text style={{color:'#334155',fontSize:16}}>{name ? `Hi ${name},` : 'Hi there,'}</Text>{lifetimeConfirmationBody(amountCents).split('\n\n').slice(0,-1).map((p,i)=><Text key={i} style={{color:'#334155',fontSize:16,lineHeight:'26px'}}>{p}</Text>)}<Button href="https://smartygym.com/smarty-workouts" style={{backgroundColor:'#e9cf7e',color:'#111111',padding:'14px 24px',borderRadius:8,fontWeight:700}}>Start exploring</Button></Section><EmailBrandFooter/></Container></Body></Html>;
export const template = {component:Email,subject:LIFETIME_CONFIRMATION_TITLE,displayName:'Lifetime purchase confirmation',previewData:{name:'Haris',amountCents:11999}} satisfies TemplateEntry;
