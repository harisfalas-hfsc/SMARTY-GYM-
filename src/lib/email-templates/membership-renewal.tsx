import { EmailBrandFooter } from "./brand-footer";
import React from 'react'
import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from '@react-email/components'
import type { TemplateEntry } from './registry'

interface Props {
  name?: string
  membership?: string
  when?: string
  tomorrow?: boolean
  manageUrl?: string
}

const title = (tomorrow?: boolean) =>
  tomorrow ? 'Your membership renews tomorrow' : 'Your membership renews in 3 days'

const Email = ({ name, membership, when, tomorrow, manageUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{title(tomorrow)}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>SMARTYGYM</Text>
        <Heading style={heading}>{title(tomorrow)}</Heading>
        <Text style={text}>{name ? `Hi ${name},` : 'Hi,'}</Text>
        <Text style={text}>
          {`A friendly heads-up: your ${membership ?? 'SmartyGym membership'} renews${when ? ` on ${when}` : ' soon'}.`}
        </Text>
        <Text style={text}>
          Nothing to do: your card on file will be charged automatically and your training continues
          without a break.
        </Text>
        {manageUrl ? (
          <Button href={manageUrl} style={button}>
            Open My account
          </Button>
        ) : null}
        <Text style={text}>
          You can update your card or stop the renewal any time from My account.
        </Text>
        <Hr style={hr} />
        <EmailBrandFooter />
      </Container>
    </Body>
  </Html>
)

export const template = {
  component: Email,
  subject: (data: Record<string, any>) =>
    data['tomorrow'] ? 'Your SmartyGym membership renews tomorrow' : 'Your SmartyGym membership renews in 3 days',
  displayName: 'Membership renewal reminder (member)',
  previewData: {
    name: 'Alex',
    membership: 'SmartyGym Monthly membership (€6.99/month)',
    when: '10 January 2027',
    tomorrow: false,
    manageUrl: 'https://smartygym.com/account',
  },
} satisfies TemplateEntry

const main = { backgroundColor: '#ffffff', fontFamily: 'Arial, Helvetica, sans-serif' }
const container = { padding: '28px 24px', maxWidth: '560px' }
const brand = { fontSize: '12px', letterSpacing: '2px', color: '#2563eb', fontWeight: 700 as const }
const heading = { fontSize: '22px', color: '#0b1220', margin: '8px 0 12px' }
const text = { fontSize: '15px', lineHeight: '24px', color: '#1f2937' }
const button = {
  backgroundColor: '#2563eb',
  color: '#ffffff',
  fontSize: '15px',
  fontWeight: 700 as const,
  padding: '12px 20px',
  borderRadius: '12px',
  display: 'inline-block',
  textDecoration: 'none',
  margin: '8px 0 4px',
}
const hr = { borderColor: '#e5e7eb', margin: '20px 0' }

export default Email
