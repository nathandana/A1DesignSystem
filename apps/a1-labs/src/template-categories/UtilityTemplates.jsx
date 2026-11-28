import { React, useState, Button, Heading, MessageEmptyState, Paragraph, Section, Stack, TextField, Shell, Intro, Region, Summary, DemoForm } from './templateKit.jsx'

export const defaultLayout = 'empty-state'
const messages = {
  'empty-state': { icon: 'bookmark_add', title: 'Your next adventure starts here', body: 'Save a place you would like to visit and it will appear in this collection.', action: 'Add an example place', result: 'Riverside Loop has been added to your collection.' },
  'error-page': { icon: 'wrong_location', title: 'We could not find that page', body: 'The address may have changed, or the page may no longer be available. You can return to the overview and try again.', action: 'Return to overview', result: 'You are back at the Northstar overview. Your saved places are still available.' },
  'access-denied': { icon: 'lock', title: 'This space is for the visitor team', body: 'You are signed in, but your account does not have access to this workspace. Ask the workspace owner to invite you.', action: 'Request access', result: 'Your access request has been recorded in this example.' },
  'maintenance-page': { icon: 'construction', title: 'A short pause for improvements', body: 'Northstar will be unavailable on Sunday, Dec. 6, from 2 to 3 a.m. Your bookings and saved places will be here when we return.', action: 'Check maintenance update', result: 'Planned maintenance is on schedule. The next update is expected at 2:30 a.m.' },
  'session-expired': { icon: 'schedule', title: 'Please sign in again', body: 'Your session ended after a period of inactivity. Your saved bookings are safe.', action: 'Sign in again' },
  'service-unavailable': { icon: 'cloud_off', title: 'We are having trouble connecting', body: 'Bookings are temporarily unavailable. Please try again in a moment. Existing reservations are unchanged.', action: 'Try again', result: 'The example service is still unavailable. Please try again later.' },
}
function PrintPage() {
  return <Section padding="md" contentWidth="sm" gap="lg"><Intro title="Your Riverside group visit">Keep a copy of these details for the day.</Intro><Summary items={[["Contact", 'Alex Morgan'], ['Date', 'Saturday, Dec. 12, 2026'], ['Time', '10 a.m.–noon'], ['Visitors', '8'], ['Meeting point', 'Visitor center reception']]} /><Region title="Before you arrive"><Paragraph>Arrive 15 minutes early. Bring drinking water, comfortable footwear and a waterproof jacket. The planned route is step-free.</Paragraph></Region><Region title="Directions"><Paragraph>Use the east entrance on Park Lane. Accessible parking is beside the visitor center. The number 12 bus stops at the park gates.</Paragraph></Region><Button onClick={event => event.currentTarget.ownerDocument.defaultView.print()}>Print confirmation</Button></Section>
}
export function UtilityTemplates({ layout = defaultLayout }) {
  const [result, setResult] = useState('')
  const [signIn, setSignIn] = useState(false)
  const message = messages[layout]
  return <Shell brand="Northstar" minimal className={layout === 'print-friendly-page' ? 'a1-template-print' : ''}>{layout === 'print-friendly-page' ? <PrintPage /> : <Section padding="md" contentWidth="xs" gap="lg">
    {layout === 'coming-soon' ? <Stack gap="lg"><Intro title="Find your people. Share the outdoors.">Northstar Groups will help neighbors plan walks, share local knowledge and explore together.</Intro><Region title="Be the first to hear"><DemoForm submit="Keep me updated" success="You are on the example interest list. No email was sent."><TextField label="Email address" type="email" autoComplete="email" placeholder="you@example.com" required /></DemoForm></Region><Paragraph size="sm" color="muted">One launch update. No weekly newsletter.</Paragraph></Stack> : <>
      <MessageEmptyState scale="page" icon={message.icon} title={message.title} description={message.body} action={<Button onClick={() => layout === 'session-expired' ? setSignIn(true) : setResult(message.result)}>{message.action}</Button>} />
      {result && <Paragraph role="status">{result}</Paragraph>}
      {signIn && <DemoForm submit="Sign in" success="You are signed in to this local example."><TextField label="Email address" type="email" autoComplete="username" required /><TextField label="Password" type="password" autoComplete="current-password" required /></DemoForm>}
      {layout === 'maintenance-page' && <Summary items={[["Maintenance window", 'Dec. 6, 2026 · 2–3 a.m. Eastern'], ['Affected services', 'Bookings and account access']]} />}
    </>}
  </Section>}</Shell>
}
