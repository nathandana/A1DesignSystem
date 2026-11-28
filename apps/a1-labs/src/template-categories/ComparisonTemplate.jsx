import { React, useState, useEffect, useRef, Accordion, Button, Card, DefinitionList, Heading, Icon, MessageBadge, Paragraph, Stack, Switch } from './templateKit.jsx'

const plans = [
  { id: 'personal', name: 'Personal', description: 'For individuals getting started with a simple project', yearly: 0, monthly: 0 },
  { id: 'pro', name: 'Pro', description: 'Advanced qualitative analysis with power user features', yearly: 15, monthly: 20 },
  { id: 'team', name: 'Team', description: 'Standardize research and insights discovery for teams', yearly: 350, monthly: 420 },
  { id: 'business', name: 'Business', description: 'Scale research with advanced collaboration and security', yearly: 1200, monthly: 1440 },
]
const features = [
  ['Included users', ['Up to 1', '1–4', '5+', '10+']],
  ['Projects', ['3', 'Unlimited', 'Unlimited', 'Unlimited']],
  ['Free viewer users', [false, false, 'Unlimited', 'Unlimited']],
  ['Transcription hours', ['3 hours / month', '10 hours / month', '30 hours / month', 'Unlimited']],
  ['Folders', ['1', '3', '5', 'Unlimited']],
  ['Charts', [false, true, true, true]],
  ['Extensions', [false, false, '3', 'Unlimited']],
  ['Templates', [false, false, '3', 'Unlimited']],
  ['Private projects', [false, false, true, true]],
  ['Priority support', [false, false, true, true]],
  ['Single sign-on', [false, false, false, true]],
]

export function ComparisonTemplate() {
  const root = useRef(null)
  const [mobile, setMobile] = useState(false)
  const [yearly, setYearly] = useState(true)
  const [current, setCurrent] = useState('personal')
  const [selection, setSelection] = useState('')
  useEffect(() => {
    const view = root.current.ownerDocument.defaultView
    const max = view.getComputedStyle(root.current.ownerDocument.documentElement).getPropertyValue('--breakpoint-sm-max').trim()
    const query = view.matchMedia(`(max-width: ${max})`)
    const update = () => setMobile(query.matches)
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  const price = plan => <Stack direction="row" gap="sm" align="center" wrap>
    <Heading as="p" size="lg">{plan.yearly === 0 ? 'Free' : `$${(yearly ? plan.yearly : plan.monthly).toLocaleString('en-US')}`}</Heading>
    {plan.yearly > 0 && <Paragraph size="xs">per month<br />{yearly ? 'billed yearly' : 'billed monthly'}</Paragraph>}
  </Stack>
  const action = plan => <Button fullWidth variant={current === plan.id ? 'secondary' : 'primary'} aria-label={`${current === plan.id ? 'Keep' : 'Upgrade to'} ${plan.name}`} onClick={() => { setCurrent(plan.id); setSelection(`${plan.name} selected.`) }}>{current === plan.id ? `Keep ${plan.name}` : 'Upgrade'}</Button>
  return <div ref={root}><Stack gap="xl">
    <Heading as="h1" size="xl" align="center">Get more out of Northstar</Heading>
    {mobile ? <Stack as="section" aria-label="Plan comparison" gap="lg">
      <Stack align="start"><Switch label="Pay yearly" checked={yearly} onChange={setYearly} /></Stack>
      {plans.map((plan, index) => <Card key={plan.id} as="article" aria-labelledby={`plan-${plan.id}`}>
        <Stack gap="md">
          <Stack direction="row" gap="sm" align="center" justify="between" wrap>
            <Heading id={`plan-${plan.id}`} as="h2" size="md">{plan.name}</Heading>
            {current === plan.id && <MessageBadge status="neutral" subtle icon={null}>Current plan</MessageBadge>}
          </Stack>
          <Paragraph color="muted">{plan.description}</Paragraph>
          {price(plan)}
          <Accordion label={`${plan.name} features`} size="sm">
            <DefinitionList size="sm" direction="column" items={features.map(([label, values]) => ({
              label,
              value: typeof values[index] === 'boolean' ? (values[index] ? 'Included' : 'Not included') : values[index],
            }))} />
          </Accordion>
          {action(plan)}
        </Stack>
      </Card>)}
    </Stack> : <div className="a1-template-comparison__scroll" role="region" aria-label="Plan comparison" tabIndex={0}>
      <table className="a1-template-comparison">
        <caption className="a1-sr-only">Compare Northstar plans and included features</caption>
        <thead><tr>
          <td className="a1-template-comparison__billing"><Switch label="Pay yearly" checked={yearly} onChange={setYearly} /></td>
          {plans.map(plan => <th key={plan.id} scope="col" data-current={current === plan.id || undefined} className="a1-template-comparison__plan-cell">
            {current === plan.id && <div className="a1-template-comparison__badge"><MessageBadge status="neutral" subtle icon={null}>Current plan</MessageBadge></div>}
            <div className="a1-template-comparison__plan">
              <Heading as="h2" size="md">{plan.name}</Heading>
              <Paragraph color="muted">{plan.description}</Paragraph>
              {price(plan)}
              {action(plan)}
            </div>
          </th>)}
        </tr></thead>
        <tbody>{features.map(([label, values]) => <tr key={label}>
          <th scope="row"><Paragraph weight="semibold">{label}</Paragraph></th>
          {values.map((value, index) => <td key={plans[index].id} data-current={current === plans[index].id || undefined}>
            {typeof value === 'boolean' ? <>{value && <Icon name="check" aria-hidden="true" />}<span className="a1-sr-only">{value ? 'Included' : 'Not included'}</span></> : value}
          </td>)}
        </tr>)}</tbody>
      </table>
    </div>}
    {selection && <Paragraph role="status">{selection}</Paragraph>}
  </Stack></div>
}
