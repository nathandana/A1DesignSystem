import { ShoppingDetails } from './ShoppingDetails.jsx'
import { CheckoutFlow } from './CheckoutFlow.jsx'
import { React, useState, useEffect, useRef, Accordion, Card, DateField, Grid, GridItem, Button, ButtonContainer, IconButton, Heading, Paragraph, Section, Stack, TextField, TextareaField, SelectField, StepTracker, StickyActions, Shell, Intro, Region, Columns, Summary, DemoForm, ContactFields } from './templateKit.jsx'

export const defaultLayout = 'short-form'
function VisitFields() {
  return <><SelectField label="Preferred location" defaultValue="Riverside Park"><option>Riverside Park</option><option>Woodland Center</option><option>Meadow Garden</option></SelectField><DateField label="Visit date" defaultValue="2026-12-12" required /><TextField label="Number of visitors" type="number" min="1" max="40" defaultValue="8" required /></>
}
function Guidance() {
  return <Region title="Planning a group visit"><Paragraph>Bookings are free for community groups. We will reply within two working days to confirm your guide and meeting point.</Paragraph><Heading as="h3" size="sm">What to include</Heading><Paragraph>Tell us your group size, preferred date and any access requirements. You can change these details before your visit.</Paragraph><Heading as="h3" size="sm">Need a hand?</Heading><Paragraph>Use the notes field to request a call from our visitor team.</Paragraph></Region>
}
function ContextualForm({ children }) {
  const root = useRef(null)
  const [singleColumn, setSingleColumn] = useState(false)
  useEffect(() => {
    const view = root.current.ownerDocument.defaultView
    const max = view.getComputedStyle(root.current.ownerDocument.documentElement).getPropertyValue('--breakpoint-sm-max').trim()
    const query = view.matchMedia(`(max-width: ${max})`)
    const update = () => setSingleColumn(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  return <div ref={root}><Grid columns={{ xs: 1, md: 3 }} gap="lg" alignItems="start">
    <GridItem span={{ xs: 1, md: 2 }}><Stack gap="lg">
      {singleColumn && <Accordion label="Help with your request"><Guidance /></Accordion>}
      {children}
    </Stack></GridItem>
    {!singleColumn && <GridItem span={{ xs: 1, md: 1 }}><Card><Guidance /></Card></GridItem>}
  </Grid></div>
}
function StepForm() {
  const [step, setStep] = useState(0)
  const [done, setDone] = useState(false)
  const [details, setDetails] = useState({
    name: 'Alex Morgan', email: 'alex@example.com', location: 'Riverside Park', date: '2026-12-12',
    group: 'Riverside neighbors', visitors: '8', groupType: 'Community group', access: '', phone: '',
  })
  const field = key => ({ value: details[key], onChange: event => setDetails(current => ({ ...current, [key]: event.target.value })) })
  const labels = ['Your details', 'Visit details', 'Your group', 'Access and support', 'Review']
  const lastStep = step === labels.length - 1
  if (done) return <Confirmation {...details} />
  return <Stack gap="lg">
    <Intro title="Plan a visit together">Tell us about your group and your preferred date.</Intro>
    <Paragraph role="status">Step {step + 1} of {labels.length} · {labels[step]}</Paragraph>
    <Stack as="form" gap="md" onSubmit={event => { event.preventDefault(); lastStep ? setDone(true) : setStep(step + 1) }}>
      <Heading as="h2" size="md">{labels[step]}</Heading>
      {step === 0 && <><TextField label="Full name" autoComplete="name" {...field('name')} required /><TextField label="Email address" type="email" autoComplete="email" {...field('email')} required /></>}
      {step === 1 && <><SelectField label="Location" {...field('location')}><option>Riverside Park</option><option>Woodland Center</option><option>Meadow Garden</option></SelectField><TextField label="Visit date" type="date" {...field('date')} required /><Paragraph size="sm" color="muted">We will confirm guide availability before your booking is final.</Paragraph></>}
      {step === 2 && <><TextField label="Group name" {...field('group')} required /><SelectField label="Group type" {...field('groupType')}><option>Community group</option><option>School group</option><option>Friends and family</option></SelectField><TextField label="Number of visitors" type="number" min="1" max="40" {...field('visitors')} required /><Paragraph size="sm" color="muted">Include everyone attending, including organizers and accompanying adults.</Paragraph></>}
      {step === 3 && <><TextareaField label="Access requirements (optional)" hint="Tell us about step-free routes, rest breaks or other support your group needs." {...field('access')} /><TextField label="Contact phone (optional)" type="tel" autoComplete="tel" {...field('phone')} /><Paragraph>Our visitor team can help adapt the route. We will only use these details to arrange your visit.</Paragraph></>}
      {lastStep && <><Summary items={[["Name", details.name], ['Email', details.email], ['Location', details.location], ['Visit date', details.date], ['Group', details.group], ['Group type', details.groupType], ['Visitors', details.visitors], ['Access requirements', details.access || 'None specified'], ['Contact phone', details.phone || 'Not provided']]} /><Paragraph>Check your information before submitting. Use Back to update a previous step.</Paragraph></>}
      <StickyActions contentWidth="xs" role="group" aria-label="Form navigation">
        <StepTracker steps={labels.length} currentStep={step + 1} align="center" />
        <ButtonContainer size="lg" fillButtons>
          {step > 0 && <IconButton type="button" icon="arrow_back" label="Back" variant="secondary" size="lg" onClick={() => setStep(step - 1)} />}
          <Button type="submit" variant="primary">{lastStep ? 'Submit request' : `Next: ${labels[step + 1]}`}</Button>
        </ButtonContainer>
      </StickyActions>
    </Stack>
  </Stack>
}
function Confirmation({ name = 'Alex Morgan', location = 'Riverside Park', date = 'Dec. 12, 2026' }) {
  return <Stack gap="lg"><Intro title="Your visit is one step closer.">Thanks, {name.split(' ')[0]}. We will email you when your group visit is confirmed.</Intro><Summary items={[["Reference", 'NS-2048'], ['Location', location], ['Requested date', date]]} /><Region title="What happens next"><Paragraph>Our visitor team will check guide availability and reply within two working days. Keep your reference number if you need to contact us.</Paragraph></Region></Stack>
}
function Review() {
  const [editing, setEditing] = useState(false)
  const [done, setDone] = useState(false)
  const [details, setDetails] = useState({ name: 'Alex Morgan', email: 'alex@example.com', location: 'Riverside Park', date: '2026-12-12' })
  const field = key => ({ value: details[key], onChange: event => setDetails(current => ({ ...current, [key]: event.target.value })) })
  if (done) return <Confirmation {...details} />
  return <Stack gap="lg"><Intro title="Check your request">Review your details before sending them to our visitor team.</Intro>{editing ? <Stack as="form" gap="md" onSubmit={event => { event.preventDefault(); setEditing(false) }}><TextField label="Full name" required {...field('name')} /><TextField label="Email address" type="email" required {...field('email')} /><SelectField label="Location" {...field('location')}><option>Riverside Park</option><option>Woodland Center</option></SelectField><TextField label="Visit date" type="date" required {...field('date')} /><Button type="submit">Save details</Button></Stack> : <><Summary items={[["Name", details.name], ['Email', details.email], ['Location', details.location], ['Visit date', details.date]]} /><Button variant="secondary" onClick={() => setEditing(true)}>Edit details</Button><Paragraph>By submitting, you agree that our visitor team can contact you about this booking.</Paragraph><Button onClick={() => setDone(true)}>Submit request</Button></>}</Stack>
}
export function FormTemplates({ layout = defaultLayout }) {
  if (layout === 'shopping-details') return <ShoppingDetails />
  if (layout === 'checkout-flow') return <CheckoutFlow />
  const form = <DemoForm reset={layout === 'multi-column-form'} submit="Request a visit" success="Your example request has been received. No booking was sent.">
    {layout === 'multi-column-form' ? <>
      <Columns><TextField label="First name" name="givenName" defaultValue="Alex" autoComplete="given-name" required /><TextField label="Last name" name="familyName" defaultValue="Morgan" autoComplete="family-name" required /></Columns>
      <Columns><TextField label="Email address" name="email" type="email" defaultValue="alex@example.com" autoComplete="email" required /><TextField label="Phone number" name="phone" type="tel" autoComplete="tel" defaultValue="202-555-0142" /></Columns>
      <TextField label="Street address" name="addressLine1" autoComplete="address-line1" defaultValue="24 Park Lane" required />
      <TextField label="Apartment, suite or unit (optional)" name="addressLine2" autoComplete="address-line2" />
      <Columns><TextField label="City" name="city" autoComplete="address-level2" defaultValue="Riverside" required /><TextField label="State or region" name="region" autoComplete="address-level1" defaultValue="California" required /></Columns>
      <Columns><TextField label="Postal code" name="postalCode" autoComplete="postal-code" defaultValue="92501" required /><SelectField label="Country" name="country" autoComplete="country-name" defaultValue="United States"><option>United States</option><option>Canada</option><option>United Kingdom</option></SelectField></Columns>
      <Columns weights={[2, 1]}><DateField label="Visit date" defaultValue="2026-12-12" required /><TextField label="Group size" type="number" min="1" defaultValue="8" /></Columns>
    </> : <><Region title={layout === 'long-form' ? '1. Your details' : undefined}><ContactFields /></Region>{!['short-form', 'short-form-card'].includes(layout) && <Region title="2. Your visit"><VisitFields /></Region>}</>}
    <Region title={layout === 'long-form' ? '3. Access and support' : undefined}><TextareaField label="Anything we should know?" placeholder="Tell us about access requirements or questions about your visit." /></Region>
    {layout === 'long-form' && <Region title="4. Staying in touch"><SelectField label="Preferred contact method"><option>Email</option><option>Phone</option></SelectField><TextField label="Phone number (optional)" type="tel" autoComplete="tel" /><Paragraph size="sm" color="muted">We will only use these details to arrange your visit.</Paragraph></Region>}
  </DemoForm>
  return <Shell brand="Northstar Visits" showFooter={layout !== 'multi-step-form'}><Section padding="md" surface={layout === 'short-form-card' ? 'raised' : undefined} contentWidth={layout === 'form-with-contextual-guidance' ? 'xl' : layout === 'multi-column-form' ? 'md' : 'xs'} gap="lg">
    {!['confirmation-page', 'multi-step-form', 'review-and-submit'].includes(layout) && <Intro title={layout === 'review-and-submit' ? 'Check your request' : 'Plan a visit together'}>{layout === 'review-and-submit' ? 'Review your details before sending them to our visitor team.' : 'Tell us a little about your group and we will help plan a welcoming day.'}</Intro>}
    {layout === 'confirmation-page' ? <Confirmation /> : layout === 'multi-step-form' ? <StepForm /> : layout === 'review-and-submit' ? <Review /> : layout === 'form-with-contextual-guidance' ? <ContextualForm>{form}</ContextualForm> : layout === 'short-form-card' ? <Card>{form}</Card> : form}
  </Section></Shell>
}
