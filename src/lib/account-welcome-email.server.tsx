import React from 'react';
import { render } from '@react-email/render';
import { Email } from './email-templates/account-welcome';
import { ACCOUNT_WELCOME_TITLE } from './membership-message-content';

export async function sendAccountWelcomeEmail(email:string,name:string,key:string) {
  const apiKey=process.env['LOVABLE_API_KEY'],resendKey=process.env['RESEND_API_KEY'];
  if(!apiKey || !resendKey) throw new Error('Welcome email service is not configured');
  const element=React.createElement(Email,{name});
  const html=await render(element),text=await render(element,{plainText:true});
  const response=await fetch('https://connector-gateway.lovable.dev/resend/emails',{
    method:'POST',headers:{'Content-Type':'application/json',Authorization:`Bearer ${apiKey}`,'X-Connection-Api-Key':resendKey,'Idempotency-Key':key},
    body:JSON.stringify({from:'SMARTYGYM <no-reply@smartygym.com>',to:[email],subject:ACCOUNT_WELCOME_TITLE,html,text}),
  });
  if(!response.ok) throw new Error(`Welcome email failed [${response.status}]: ${await response.text()}`);
  const result=await response.json() as {id?:string;message?:string};
  if(!result.id) throw new Error(result.message || 'Welcome email was not accepted');
}
