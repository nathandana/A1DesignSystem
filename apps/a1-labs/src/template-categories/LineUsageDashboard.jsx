import React, { useMemo, useState } from 'react'
import { Accordion, Avatar, BarChart, Button, Card, Divider, Grid, GridItem, Heading, LineChart, MessageBadge, PageLayout, PageTitle, Paragraph, Section, SegmentedControl, Stack, Stat } from '@gtivr4/a1-design-system-react'

const days = ['Nov 11', 'Nov 15', 'Nov 19', 'Nov 23', 'Nov 27', 'Dec 1', 'Dec 5', 'Dec 9']
const usage = {
  data: [0.8, 1.2, 0.9, 9.8, 5.4, 3.7, 2.5, 2.4],
  text: [3, 5, 4, 8, 7, 6, 5, 4],
  talk: [10, 14, 8, 19, 13, 15, 12, 10],
}
const labels = { data: ['Data', 'GB'], text: ['Text', 'messages'], talk: ['Talk', 'minutes'] }
function AccountCard() {
  return <Card><Stack gap="md" align="center"><MessageBadge status="info" subtle icon="sync">Cycle renews in 13 days</MessageBadge><Avatar name="Alex Morgan" size="xl" /><Stack gap="xs" align="center"><Heading as="h2" size="lg">Alex Morgan</Heading><Paragraph color="muted">(202) 555-0146</Paragraph></Stack><Stack direction="row" gap="xs" wrap justify="center"><MessageBadge status="neutral" subtle>Annual</MessageBadge><MessageBadge status="neutral" subtle>eSIM</MessageBadge><MessageBadge status="neutral" subtle>Multi-network</MessageBadge></Stack><Divider space="none" /><Heading as="h3" size="sm">Unlimited Premium</Heading><Paragraph color="muted" align="center">Primary network · Northstar Mobile</Paragraph><Paragraph size="sm" color="muted" align="center">Backup network · Connected</Paragraph></Stack></Card>
}
function UsageCard() {
  const [region, setRegion] = useState('domestic')
  const [metric, setMetric] = useState('data')
  const [view, setView] = useState('line')
  const [mode, setMode] = useState('simple')
  const values = useMemo(() => usage[metric].map((value, index) => ({ day: days[index], value: region === 'domestic' ? value : Number((value * 0.2).toFixed(1)) })), [metric, region])
  const total = values.reduce((sum, item) => sum + item.value, 0)
  const unit = labels[metric][1]
  const Chart = view === 'line' ? LineChart : BarChart
  return <Stack gap="lg"><Stack direction={{ xs: 'column', md: 'row' }} justify="between" align={{ md: 'center' }} gap="md"><Stack gap="xs"><Heading as="h2" size="lg">Current cycle</Heading><Paragraph color="muted">Nov. 11–Dec. 11, 2026</Paragraph></Stack><SegmentedControl aria-label="Usage detail" value={mode} onChange={setMode} options={[{value:'simple',label:'Simple'}, {value:'advanced',label:'Advanced'}]} /></Stack>
    <Grid columns={{ xs: 1, sm: 3 }} gap="md">{Object.entries(labels).map(([key, [title, suffix]]) => <GridItem key={key}><Card><Stack gap="md"><Heading as="h3" size="md">{title}</Heading><Stat title="Used this cycle" value={usage[key].reduce((sum, value) => sum + value, 0).toFixed(key === 'data' ? 1 : 0)} suffix={` ${suffix}`} format="none" size="lg" /></Stack></Card></GridItem>)}</Grid>
    <Card><Stack gap="lg"><Stack direction={{ xs: 'column', lg: 'row' }} align={{ lg: 'center' }} justify="between" gap="md"><Heading as="h3" size="md">Usage this cycle</Heading><Stack direction="row" wrap gap="sm"><SegmentedControl aria-label="Usage region" value={region} onChange={setRegion} options={[{value:'domestic',label:'Domestic'}, {value:'international',label:'International'}]} /><SegmentedControl aria-label="Usage type" value={metric} onChange={setMetric} options={[{value:'data',label:'Data'}, {value:'text',label:'Text'}, {value:'talk',label:'Talk'}]} /></Stack></Stack><Chart data={values} xKey="day" series={[{ key:'value', label:`${labels[metric][0]} (${unit})`, tone:'accent' }]} height="sm" showLegend={false} aria-label={`${region} ${labels[metric][0].toLowerCase()} usage by date in ${unit}`} /><Grid columns={{ xs: 1, sm: 2 }} gap="md"><GridItem><Stat title="Daily average" value={(total / 31).toFixed(metric === 'data' ? 1 : 0)} suffix={` ${unit}`} format="none" /></GridItem><GridItem><Stat title="Usage this cycle" value={total.toFixed(metric === 'data' ? 1 : 0)} suffix={` ${unit}`} format="none" /></GridItem></Grid>{mode === 'advanced' && <Paragraph size="sm" color="muted">The chart shows usage for each recorded day in the selected region.</Paragraph>}<SegmentedControl aria-label="Chart style" value={view} onChange={setView} options={[{value:'line',label:'Line',icon:'show_chart'}, {value:'bar',label:'Bar',icon:'bar_chart'}]} /></Stack></Card>
  </Stack>
}
function BillingCard() { return <Card><Stack gap="md"><Stack direction="row" wrap justify="between" align="center" gap="sm"><Heading as="h2" size="lg">Billing</Heading><MessageBadge status="success" subtle icon="check">Autopay is on</MessageBadge></Stack><Stat title="Annual plan" value="$390.00" suffix=" / year" format="none" size="xl" /><Paragraph>Unlimited Premium · Renews Dec. 11, 2026</Paragraph><Divider space="none" /><Heading as="h3" size="sm">Payment method</Heading><Paragraph>Card ending in 4242 · Expires 08/28</Paragraph></Stack></Card> }
export function LineUsageDashboard() {
  const [updated, setUpdated] = useState(false)
  return <PageLayout className="a1-template-catalog"><PageTitle title="Line overview" description="Manage your plan and review this cycle’s usage." contentWidth="xl" actions={<Button variant="secondary" icon="refresh" onClick={() => setUpdated(true)}>Update</Button>}>{updated && <Paragraph role="status" size="sm">Usage is up to date.</Paragraph>}</PageTitle><Section padding="md" contentWidth="xl"><Grid columns={{ xs: 1, md: 3 }} gap="lg" alignItems="start"><GridItem><Stack gap="lg"><AccountCard /><Card><Accordion label="Add-ons" defaultOpen><Stack gap="sm"><Paragraph>Device protection</Paragraph><Paragraph>International roaming</Paragraph></Stack></Accordion></Card><Card><Accordion label="Line settings" defaultOpen><Stack gap="sm"><Paragraph>Plan and network settings</Paragraph><Paragraph>Voicemail and call preferences</Paragraph></Stack></Accordion></Card></Stack></GridItem><GridItem span={{ xs: 1, md: 2 }}><Stack gap="lg"><UsageCard /><BillingCard /></Stack></GridItem></Grid></Section></PageLayout>
}
