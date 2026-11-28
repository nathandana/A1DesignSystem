import { ComparisonTemplate } from './ComparisonTemplate.jsx'
import { SideNav, TreeMenu, useRef } from './templateKit.jsx'
import { createDataset } from '../sample-data/datasets.js'
import { React, useState, useEffect, useMemo, BarChart, Button, Card, Calendar, DataTable, Divider, LineChart, MessageBadge, StatusBar, Grid, GridItem, Heading, Paragraph, Stat, Section, Stack, Switch, Tabs, TabList, Tab, TabPanel, TextField, Shell, Intro, Region, Columns, Summary, EventStream, DemoForm } from './templateKit.jsx'

export const defaultLayout = 'dashboard'
const records = createDataset('visits', 6)
const bookingRecords = createDataset('visits', 'medium')
const columns = [{ key: 'id', label: 'Reference', sortable: true }, { key: 'name', label: 'Visit', sortable: true }, { key: 'owner', label: 'Contact' }, { key: 'status', label: 'Status', type: 'badge', statusMap: { Approved: 'success', 'In review': 'info', Draft: 'neutral' } }, { key: 'date', label: 'Date', sortable: true }]
const bookingColumns = [
  ...columns.map(column => ({
    ...column,
    searchable: ['id', 'name', 'owner'].includes(column.key),
    filterable: column.key === 'status',
  })),
  { key: 'location', label: 'Location', filterable: true },
  { key: 'visitors', label: 'Visitors', type: 'number', sortable: true },
]
function RecordsTable({ browse = false }) {
  return <DataTable caption="Upcoming group visits" columns={browse ? bookingColumns : columns} rows={browse ? bookingRecords : records} scrollable />
}
function Record({ record = records[0], framed = false }) {
  const Detail = framed ? Card : React.Fragment
  return <Stack gap="lg"><Region title={record.name}><Summary items={[["Reference", record.id], ['Status', record.status], ['Contact', record.owner], ['Date', record.date], ['Group size', `${record.visitors} visitors`]]} /></Region><Columns><Detail><Region title="Visit arrangements"><Paragraph>Meet at the visitor center reception at 10 a.m. A volunteer guide will lead a relaxed walk with time for questions and a break by the river.</Paragraph></Region></Detail><Detail><Region title="Access and support"><Paragraph>A step-free route has been requested. Two accessible parking spaces are available beside the entrance.</Paragraph></Region></Detail></Columns></Stack>
}
const visitTrend = [
  { day: 'Mon', visits: 12 }, { day: 'Tue', visits: 18 }, { day: 'Wed', visits: 14 },
  { day: 'Thu', visits: 22 }, { day: 'Fri', visits: 28 }, { day: 'Sat', visits: 32 }, { day: 'Sun', visits: 24 },
]
const visitSeries = [{ key: 'visits', label: 'Visits', tone: 'info' }]
const visitLocations = [
  { name: 'Riverside Park', short: 'RIV', visits: 68, share: 45, change: '+12%', status: 'success', icon: 'park' },
  { name: 'Woodland Center', short: 'WOO', visits: 52, share: 35, change: '+8%', status: 'success', icon: 'forest' },
  { name: 'Meadow Garden', short: 'MEA', visits: 30, share: 20, change: '−4%', status: 'error', icon: 'local_florist' },
]
function ActivityChart() {
  // Same composition as a1-web’s Crypto market cards, adapted to visit reporting.
  return <Card><Stack gap="lg">
    <Stack direction="row" justify="between" align="center" gap="sm" wrap>
      <Heading as="h2" size="md">Visits this week</Heading>
      <MessageBadge status="success" subtle size="lg" icon={null}>+8% this week</MessageBadge>
    </Stack>
    <LineChart data={visitTrend} xKey="day" series={visitSeries} height="xs" curve="monotone" showGrid={false} showLegend={false} showTooltip={false} showXAxis={false} showYAxis={false} aria-label="Visits this week: Monday 12, Tuesday 18, Wednesday 14, Thursday 22, Friday 28, Saturday 32, Sunday 24" />
    <Paragraph size="sm" color="muted">150 visits · Changes compared with last week</Paragraph>
    <Divider space="none" />
    <Stack gap="md">{visitLocations.map(location => <Stack key={location.short} gap="md">
      <Grid columns={12} gap="md" alignItems="center">
        <GridItem span={3}><MessageBadge status={location.status} subtle icon={location.icon}>{location.short}</MessageBadge></GridItem>
        <GridItem span={4}><Stack gap={2}><Heading as="h3" size="sm">{location.name}</Heading><Paragraph color="muted">{location.visits} visits</Paragraph></Stack></GridItem>
        <GridItem span={5}><Stack gap="xs" align="end">
          <StatusBar value={location.share} size="lg" aria-label={`${location.name}: ${location.share}% of weekly visits`} />
          <MessageBadge status={location.status} size="md" icon={location.status === 'success' ? 'keyboard_arrow_up' : 'keyboard_arrow_down'}>{location.change}</MessageBadge>
        </Stack></GridItem>
      </Grid>
      <Divider space="none" />
    </Stack>)}</Stack>
  </Stack></Card>
}
const LIVE_INCIDENT_LATENCY_PATTERN = [
  38, 42, 45, 41, 39, 44,
  48, 52, 57, 65, 78, 86,
  94, 108, 122, 116, 92, 62,
  86, 108, 122, 92, 62, 40,
]

function toneForLatency(ms) {
  if (ms >= 105) return 'error'
  if (ms >= 80) return 'warn'
  return 'success'
}

const LIVE_INCIDENT_TRAFFIC_SEED = LIVE_INCIDENT_LATENCY_PATTERN.slice(0, 18).map((ms, index) => ({
  tick: String(index + 1),
  ms,
  tone: toneForLatency(ms),
}))

function nextIncidentTrafficPoint(previous) {
  const last = previous.at(-1)
  const lastTick = Number(last?.tick ?? previous.length)
  const nextTick = lastTick + 1
  const ms = LIVE_INCIDENT_LATENCY_PATTERN[(nextTick - 1) % LIVE_INCIDENT_LATENCY_PATTERN.length]
  return {
    tick: String(nextTick),
    ms,
    tone: toneForLatency(ms),
  }
}

function statusForLatency(ms) {
  return toneForLatency(ms)
}

function labelForLatencyStatus(status) {
  if (status === 'error') return 'Incident'
  if (status === 'warn') return 'Degraded'
  return 'Operational'
}



function ApiGatewayCard() {
  const [traffic, setTraffic] = useState(LIVE_INCIDENT_TRAFFIC_SEED)
  const latest = traffic.at(-1)?.ms ?? 0
  const status = statusForLatency(latest)
  const series = useMemo(() => [{ key: 'ms', label: 'Latency', tone: 'success' }], [])

  useEffect(() => {
    const id = window.setInterval(() => {
      setTraffic((current) => [...current.slice(1), nextIncidentTrafficPoint(current)])
    }, 1200)
    return () => window.clearInterval(id)
  }, [])

  return (
    <Card status={status}>
      <Stack gap="md">
        <Stack direction="row" gap="sm" align="start" justify="between">
          <Stack gap={2}>
            <Heading as="h2" size="md">API Gateway</Heading>
            <Paragraph size="sm" color="muted"><strong>Incident Recovery</strong></Paragraph>
          </Stack>
          <MessageBadge status={status} subtle size="lg" icon={null}>{labelForLatencyStatus(status)}</MessageBadge>
        </Stack>

        <Stack gap="xs">
          <Grid columns={5} gap="sm" alignItems="end">
            <GridItem span={1}>
              <Paragraph size="sm" color="accent"><strong>{latest}ms</strong></Paragraph>
            </GridItem>
            <GridItem span={4}>
              <BarChart
                data={traffic}
                xKey="tick"
                series={series}
                height="xs"
                showGrid={false}
                showLegend={false}
                showTooltip={false}
                showXAxis={false}
                showYAxis={false}
                aria-label="Virtual live-updating API gateway latency that degrades, errors, and recovers"
              />
            </GridItem>
          </Grid>
          <Divider space="none" />
          <Stack direction="row" justify="between" align="center">
            <Paragraph size="sm" color="muted">Recovery target</Paragraph>
            <Paragraph size="sm"><strong>{status === 'success' ? 'Met' : 'Monitoring'}</strong></Paragraph>
          </Stack>
        </Stack>
      </Stack>
    </Card>
  )
}

function Dashboard() {
  return <Stack gap="lg"><Grid columns={{ xs: 1, sm: 3 }} gap="md">{[['Upcoming visits', '24', '8 more than last month'], ['Visitors expected', '312', 'Across 6 local places'], ['Awaiting review', '4', 'Oldest received yesterday']].map(([label, value, note]) => <GridItem key={label}><Card><Stat title={label} value={value} description={note} /></Card></GridItem>)}</Grid><Columns weights={[2, 1]}><Stack gap="lg"><ActivityChart /><ApiGatewayCard /></Stack><Card><Region title="Recent activity"><EventStream dividers /></Region></Card></Columns><Region title="Coming up next"><RecordsTable /></Region></Stack>
}
function TreeWorkspace({ navigationId, navigationTitle, navigationLabel, items, selectedId, onSelect, title, backLabel, contentWidth = 'xl', children }) {
  const root = useRef(null)
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [overlay, setOverlay] = useState(false)
  useEffect(() => {
    const view = root.current.ownerDocument.defaultView
    const max = view.getComputedStyle(root.current.ownerDocument.documentElement).getPropertyValue('--breakpoint-md-max').trim()
    const query = view.matchMedia(`(max-width: ${max})`)
    const update = () => { setOverlay(query.matches); setNavigationOpen(false) }
    update()
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => {
    if (navigationOpen) root.current.querySelector('[aria-selected="true"] button[data-tree-id]')?.focus()
  }, [navigationOpen])
  const closeNavigation = () => {
    setNavigationOpen(false)
    if (overlay) root.current.querySelector('[data-workspace-nav-trigger]')?.focus()
  }
  const sidebar = <SideNav id={navigationId} open={navigationOpen} inert={overlay && !navigationOpen ? true : undefined} aria-hidden={overlay && !navigationOpen ? true : undefined} onClose={closeNavigation} collapseButtonPlacement="none" header={<Heading as="h2" size="sm">{navigationTitle}</Heading>}>
    <TreeMenu aria-label={navigationLabel} items={items} selectedId={selectedId} onSelect={id => {
      onSelect(id)
      closeNavigation()
    }} />
  </SideNav>
  return <div ref={root} onKeyDown={event => { if (event.key === 'Escape' && navigationOpen) { event.stopPropagation(); closeNavigation() } }}><Shell brand="Northstar Operations" workspace sidebar={sidebar}>
    <Section padding="md" contentWidth={contentWidth} gap="lg">
      <Intro title={title}>Everything your team needs to plan welcoming visits.</Intro>
      <div className="a1-template-mobile"><Button data-workspace-nav-trigger aria-controls={navigationId} aria-expanded={navigationOpen} variant="secondary" icon="arrow_back" onClick={() => setNavigationOpen(true)}>{backLabel}</Button></div>
      {children}
    </Section>
  </Shell></div>
}
function MasterDetail() {
  const [selected, setSelected] = useState(records[0])
  return <TreeWorkspace navigationId="booking-navigation" navigationTitle="Bookings" navigationLabel="Booking records" items={records.map(record => ({ id: record.id, label: record.name }))} selectedId={selected.id} onSelect={id => setSelected(records.find(record => record.id === id))} title="Booking workspace" backLabel="Back to bookings">
    <Record record={selected} framed />
  </TreeWorkspace>
}
function Settings() {
  const [tab, setTab] = useState('Profile')
  return <TreeWorkspace navigationId="settings-navigation" navigationTitle="Settings" navigationLabel="Account settings" items={['Profile', 'Notifications', 'Privacy'].map(label => ({ id: label, label }))} selectedId={tab} onSelect={setTab} title="Your account" backLabel="Back to settings" contentWidth="sm">
    <Region title={tab}><DemoForm>{tab === 'Profile' ? <><TextField label="Display name" defaultValue="Alex Morgan" /><TextField label="Email address" type="email" defaultValue="alex@example.com" /></> : tab === 'Notifications' ? <><Switch label="Booking updates" defaultChecked /><Switch label="Monthly local guide" defaultChecked /><Switch label="Volunteer opportunities" /></> : <><Switch label="Show my name to other group members" defaultChecked /><Switch label="Share activity with my group" /><Paragraph>You control what other members can see. Booking contacts remain available to the visitor team.</Paragraph></>}</DemoForm></Region>
  </TreeWorkspace>
}
function Schedule() {
  const [date, setDate] = useState(new Date(2026, 11, 12))
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  const events = records.filter(record => record.date === key)
  return <Columns><Calendar variant="paginated" initialMonth={{ year: 2026, month: 12 }} todayButton dimPast minDate={new Date()} selectable selectedDate={date} onChange={setDate} getDayIndicator={day => { const dayKey = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`; const count = records.filter(record => record.date === dayKey).length; return count ? `${count} scheduled ${count === 1 ? 'visit' : 'visits'}` : undefined }} /><Region title={date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}>{events.length ? events.map(record => <Card key={record.id}><Stack gap="sm"><Heading as="h3" size="sm">{record.name}</Heading><Paragraph>10 a.m. · {record.visitors} visitors</Paragraph><Paragraph>{record.owner}</Paragraph></Stack></Card>) : <Paragraph>No visits scheduled. Select Dec. 12, 14, 15, 16, 18 or 20 to see sample bookings.</Paragraph>}</Region></Columns>
}
function TabbedRecord() {
  const [tab, setTab] = useState('overview')
  return <Tabs value={tab} onChange={setTab}><TabList><Tab value="overview">Overview</Tab><Tab value="activity">Activity</Tab><Tab value="notes">Notes</Tab></TabList><TabPanel value="overview"><Record /></TabPanel><TabPanel value="activity"><EventStream /></TabPanel><TabPanel value="notes"><Region title="Visitor team notes"><Paragraph>Alex confirmed the group will arrive together. Please have eight trail maps ready at reception and check that the east gate is open.</Paragraph></Region></TabPanel></Tabs>
}
export function ApplicationTemplates({ layout = defaultLayout }) {
  if (layout === 'master-detail') return <MasterDetail />
  if (layout === 'account-and-settings') return <Settings />
  const titles = { dashboard: 'A clear view of the week ahead', 'data-table': 'Group bookings', 'master-detail': 'Booking workspace', 'record-details': 'Riverside group visit', 'tabbed-page': 'Booking NS-2048', 'account-and-settings': 'Your account', 'activity-and-timeline': 'Booking activity', 'calendar-and-schedule': 'Visit schedule', 'comparison-page': 'Choose a group experience' }
  const contentWidth = layout === 'activity-and-timeline' ? 'sm' : 'xl'
  return <Shell brand="Northstar Operations" footerContentWidth={contentWidth} footerPadding={layout === 'activity-and-timeline' ? 'md' : 'sm'}><Section padding="md" contentWidth={contentWidth} gap="lg">{layout !== 'comparison-page' && <Intro title={titles[layout]}>Everything your team needs to plan welcoming visits.</Intro>}
    {layout === 'dashboard' && <Dashboard />}{layout === 'data-table' && <RecordsTable browse />}{layout === 'record-details' && <Record />}{layout === 'tabbed-page' && <TabbedRecord />}{layout === 'activity-and-timeline' && <EventStream ordered={false} />}{layout === 'calendar-and-schedule' && <Schedule />}
    {layout === 'comparison-page' && <ComparisonTemplate />}
  </Section></Shell>
}
