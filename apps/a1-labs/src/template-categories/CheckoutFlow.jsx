import { useState } from 'react'
import { Accordion, Banner, Button, Card, Divider, Grid, GridItem, Heading, Icon, Paragraph, Section, SegmentedControl, SelectField, Stack, TextField } from '@gtivr4/a1-design-system-react'
import { Shell } from './templateKit.jsx'

const steps = ['Account', 'Phone number', 'Payment method', 'Review order']

export function CheckoutFlow() {
  const [step, setStep] = useState(1)
  const [completed, setCompleted] = useState(false)
  const [details, setDetails] = useState({ email: 'alex@example.com', phone: '202-555-0142', carrier: 'Summit Wireless', account: '', pin: '', zip: '', payment: 'card' })
  const [numberType, setNumberType] = useState('current')
  const [code, setCode] = useState('')
  const [discount, setDiscount] = useState(true)
  const [promoMessage, setPromoMessage] = useState('Promotion applied: NORTHSTAR20')
  const field = key => ({ value: details[key], onChange: event => setDetails(current => ({ ...current, [key]: event.target.value })) })
  const advance = event => { event.preventDefault(); setStep(current => current + 1) }
  const applyPromo = event => {
    event.preventDefault()
    if (code.trim().toUpperCase() === 'NORTHSTAR20') {
      setDiscount(true)
      setPromoMessage('Promotion applied: NORTHSTAR20')
    } else {
      setPromoMessage('That code was not recognized. Try NORTHSTAR20.')
    }
  }
  const summaries = [details.email, numberType === 'current' ? details.phone : 'A new phone number', details.payment === 'card' ? 'Card ending in 4242' : 'Digital wallet']

  return <Shell brand="Northstar Mobile"><Section inverse surface="panel" gradient="accent" gradientPosition="left" padding="md" contentWidth="xl"><Heading as="h1" size="xxl">Checkout</Heading></Section><Section padding="md" contentWidth="xl"><Grid columns={{ xs: 1, md: 2 }} gap="xl" alignItems="start"><GridItem><Stack gap="lg">
    {completed ? <Banner status="success" title="Example checkout complete"><Paragraph>Your order is ready. No payment was processed.</Paragraph></Banner> : steps.map((title, index) => <Stack key={title} gap="md"><Stack direction="row" justify="between" align="center" gap="sm"><Stack direction="row" gap="sm" align="center"><span className={`a1-checkout-step${index > step ? ' a1-checkout-step--upcoming' : ''}`} aria-hidden="true">{index < step ? <Icon name="check" size="xs" /> : index + 1}</span><Heading as="h2" size="lg">{title}</Heading></Stack>{index < step && <Button variant="tertiary" onClick={() => setStep(index)}>Edit {title.toLowerCase()}</Button>}</Stack>
      {index < step && <Paragraph color="muted">{summaries[index]}</Paragraph>}
      {index === step && index === 0 && <Stack as="form" gap="md" onSubmit={advance}><Paragraph>Where should we send your order details?</Paragraph><TextField label="Email address" type="email" autoComplete="email" required {...field('email')} /><Button type="submit">Continue</Button></Stack>}
      {index === step && index === 1 && <Stack as="form" gap="md" onSubmit={advance}><Paragraph>Which phone number would you like to use?</Paragraph><div><SegmentedControl size="lg" aria-label="Phone number choice" value={numberType} onChange={setNumberType} options={[{ value: 'current', label: 'My current number' }, { value: 'new', label: 'A new number' }]} /></div>{numberType === 'current' ? <><Heading as="h3" size="sm">Bring your number with you</Heading><Paragraph>Enter your current carrier details to start the transfer.</Paragraph><Grid columns={{ xs: 1, lg: 2 }} gap="md"><GridItem><TextField label="Phone number" type="tel" autoComplete="tel" required {...field('phone')} /></GridItem><GridItem><SelectField label="Current carrier" required {...field('carrier')}><option value="">Choose a carrier</option><option>Other carrier</option><option>Northstar Mobile</option><option>Summit Wireless</option></SelectField></GridItem><GridItem><TextField label="Carrier account number" required {...field('account')} /></GridItem><GridItem><TextField label="Transfer PIN" required {...field('pin')} /></GridItem><GridItem><TextField label="ZIP code" autoComplete="postal-code" required {...field('zip')} /></GridItem></Grid></> : <Paragraph>We will assign a new number when your service is activated.</Paragraph>}<Paragraph size="sm">Keep your current service active until your number transfer is complete.</Paragraph><div><Button type="submit" size="lg">Continue</Button></div></Stack>}
      {index === step && index === 2 && <Stack as="form" gap="md" onSubmit={advance}><Paragraph>Choose how you would like to pay.</Paragraph><SelectField label="Payment method" {...field('payment')}><option value="card">Card ending in 4242</option><option value="wallet">Digital wallet</option></SelectField><Button type="submit">Continue</Button></Stack>}
      {index === step && index === 3 && <Stack gap="md"><Paragraph>Review your details and order summary before placing your order.</Paragraph><Button onClick={() => setCompleted(true)}>Place order</Button></Stack>}
      {index < steps.length - 1 && <Divider />}
    </Stack>)}
  </Stack></GridItem><GridItem><Stack as="aside" gap="md" aria-label="Order summary"><Heading as="h2" size="lg">Order summary</Heading>{promoMessage && <Banner status={discount && promoMessage.startsWith('Promotion applied') ? 'success' : 'error'}><Paragraph role="status">{promoMessage}</Paragraph></Banner>}<Section surface="info" radius="md" padding="sm" gap="md"><Accordion label="Have a promo or referral code?" defaultOpen><Stack as="form" gap="sm" onSubmit={applyPromo}><TextField label="Promo code" hint="Try NORTHSTAR20" value={code} onChange={event => setCode(event.target.value)} /><Button type="submit" variant="secondary">Apply code</Button>{discount && <Stack gap="sm"><Paragraph>Applied promotions or referrals</Paragraph><Card><Stack gap="xs"><Heading as="h3" size="xs">NORTHSTAR20</Heading><Paragraph>20% off the annual plan</Paragraph><Button type="button" variant="tertiary" onClick={() => { setDiscount(false); setPromoMessage(''); setCode('') }}>Remove code</Button></Stack></Card></Stack>}</Stack></Accordion></Section><Section surface="info" radius="lg" padding="sm" gap="md"><Heading as="h3" size="md">Due today</Heading><Divider /><Stack direction="row" justify="between" gap="sm"><Paragraph>Bring your own phone</Paragraph><Paragraph>$0.00</Paragraph></Stack><Divider /><Stack direction="row" justify="between" gap="sm"><Paragraph>Annual unlimited plan</Paragraph><Paragraph>$450.00</Paragraph></Stack><Paragraph size="sm" color="muted">One year of phone service</Paragraph><Divider /><Stack direction="row" justify="between" gap="sm"><Paragraph>eSIM</Paragraph><Paragraph>$0.00</Paragraph></Stack>{discount && <><Divider /><Stack direction="row" justify="between" gap="sm"><Paragraph>NORTHSTAR20</Paragraph><Paragraph>−$90.00</Paragraph></Stack></>}<Divider /><Stack direction="row" justify="between" gap="sm"><Heading as="h3" size="sm">Total</Heading><Heading as="p" size="sm">{discount ? '$360.00' : '$450.00'}</Heading></Stack></Section></Stack></GridItem></Grid></Section></Shell>
}
