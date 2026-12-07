import { useMemo, useState } from 'react'
import { Accordion, BarChart, Button, Card, Grid, Heading, Paragraph, Slider, Stack, Stat } from '@gtivr4/a1-design-system-react'
import { anchors, categories, chartRow, closestStage, distribution, familiarityLabels, maturityLabels, roundDistribution } from './model.js'
import './decision-ownership.css'

const series = categories.map(({ key, label, tone }) => ({ key, label, tone }))
const scenarios = [
  { title:'Greenfield project', task:'Create a novel AI-powered internal application.', assets:'Foundational tokens, core components, general rules and skills.', decisions:'Define workflows and the interaction model; create patterns as needs emerge.' },
  { title:'New product in an existing ecosystem', task:'Create a customer energy management product.', assets:'Brand foundations, core components and selected reusable patterns.', decisions:'Develop new workflows, navigation, information architecture and domain interactions.' },
  { title:'Established enterprise application', task:'Add a customer management screen.', assets:'Application shell, data tables, filters, forms and common task patterns.', decisions:'Resolve data requirements, information hierarchy and task-specific composition.' },
  { title:'Established public website', task:'Add a new service page.', assets:'Global navigation, header and footer, page templates, content sections and responsive conventions.', decisions:'Choose page-specific messaging and content around business objectives.' },
]
const fmt = value => `${value.toFixed(1)}%`

function Comparison({ title, description, rows, labels, selected, onSelect }) {
  return <Stack gap="sm">
    <BarChart title={title} description={description} data={rows} series={series} stacked height="md" showLegend={false} formatValue={value => `${Number(value).toFixed(1)}%`} />
    <Paragraph size="sm" color="muted">Select a comparison to move the slider:</Paragraph>
    <Stack direction="row" gap="xs" wrap>{labels.map((label, i) => <Button key={label} size="sm" variant={selected === i ? 'primary' : 'secondary'} aria-pressed={selected === i} onClick={() => onSelect(i)}>{label}</Button>)}</Stack>
    <Accordion label={`View ${title.toLowerCase()} values`}><Stack gap="xs">{rows.map((row, index) => { const totals = roundDistribution(categories.map(c => row[c.key])); return <Paragraph key={row.name} size="sm"><strong>{labels[index]}:</strong> {categories.map((c, i) => `${c.label} ${totals[i]}%`).join('; ')}</Paragraph> })}</Stack></Accordion>
  </Stack>
}

function Landscape({ maturity, familiarity }) {
  return <figure className="a1-decision-landscape">
    <svg viewBox="-4 -4 108 108" role="img" aria-label={`Decision landscape: maturity ${fmt(maturity)}, project familiarity ${fmt(familiarity)}.`}>
      <rect x="0" y="0" width="100" height="100" className="a1-decision-landscape__background" />
      <path d="M 50 0 V 100 M 0 50 H 100" className="a1-decision-landscape__grid" />
      <circle cx={maturity} cy={100-familiarity} r="2.8" className="a1-decision-landscape__point" />
    </svg>
    <figcaption><Stack gap="xs"><Paragraph size="sm"><strong>Vertical:</strong> greenfield at the bottom; established product at the top. <strong>Horizontal:</strong> instructions at the left; mature system at the right.</Paragraph><Grid columns={{xs:1,sm:2}} gap="xs"><Paragraph size="sm">Upper left: known requirements, repeated implementation</Paragraph><Paragraph size="sm">Upper right: maximum reuse, minimal reinvention</Paragraph><Paragraph size="sm">Lower left: maximum decision and implementation burden</Paragraph><Paragraph size="sm">Lower right: strong foundations, contextual exploration</Paragraph></Grid><Paragraph size="sm">Current position: {fmt(maturity)} system maturity and {fmt(familiarity)} project familiarity.</Paragraph></Stack></figcaption>
  </figure>
}

export function DecisionOwnershipExplorer() {
  const [maturity, setMaturity] = useState(66.7)
  const [familiarity, setFamiliarity] = useState(100)
  const [category, setCategory] = useState(0)
  const values = distribution(maturity, familiarity)
  const rounded = roundDistribution(values)
  const maturityRows = useMemo(() => anchors.map((a,i) => chartRow(['Instructions', 'Components', 'Intelligent', 'Mature'][i], distribution(a, familiarity))), [familiarity])
  const familiarityRows = useMemo(() => anchors.map((a,i) => chartRow(['Greenfield', 'Ecosystem', 'Enterprise', 'Website'][i], distribution(maturity, a))).reverse(), [maturity])
  const mi = closestStage(maturity), fi = closestStage(familiarity)
  return <Stack gap="lg">
    <Card><Stack gap="lg">
      <Stack gap="xs"><Heading as="h3" size="md">Decision ownership explorer</Heading><Paragraph>Move either slider to explore how the illustrative distribution changes. Select a category to see an example. The numbers are hypothetical, not research findings or productivity predictions.</Paragraph></Stack>
      <Grid columns={{xs:1,md:2}} gap="lg">
        <Stack gap="xs"><Slider label="Design system maturity" min={0} max={100} step={0.1} value={maturity} onChange={setMaturity} formatValue={value => `${fmt(value)} — ${maturityLabels[closestStage(value)]}`} /><Paragraph size="sm"><strong>{fmt(maturity)}</strong> · Closest: {maturityLabels[mi]}</Paragraph><Paragraph size="sm" color="muted">Instructions only → Mature intelligent design system</Paragraph></Stack>
        <Stack gap="xs"><Slider label="Project familiarity" min={0} max={100} step={0.1} value={familiarity} onChange={setFamiliarity} formatValue={value => `${fmt(value)} — ${familiarityLabels[closestStage(value)]}`} /><Paragraph size="sm"><strong>{fmt(familiarity)}</strong> · Closest: {familiarityLabels[fi]}</Paragraph><Paragraph size="sm" color="muted">Greenfield project → Established product</Paragraph></Stack>
      </Grid>
      <figure className="a1-decision-distribution"><div className="a1-decision-distribution__bar" aria-hidden="true">{values.map((value,i) => <div key={categories[i].key} className={`a1-decision-distribution__segment a1-decision--${categories[i].key}`} style={{flexGrow:value}} onClick={() => setCategory(i)}>{value >= 12 ? `${rounded[i]}%` : ''}</div>)}</div><figcaption><Paragraph size="sm">Illustrative decision distribution; segments total 100%.</Paragraph></figcaption></figure>
      <Stack className="a1-decision-legend" direction="row" gap="xs" wrap>{categories.map((c,i) => <Button key={c.key} variant={category === i ? 'primary' : 'secondary'} size="sm" aria-pressed={category === i} onClick={() => setCategory(i)}><span className={`a1-decision-legend__swatch a1-decision--${c.key}`} aria-hidden="true" />{c.label}: {rounded[i]}%</Button>)}</Stack>
      <Paragraph><strong>{categories[category].label}:</strong> {categories[category].example}</Paragraph>
      <Grid columns={{xs:1,sm:3}} gap="md"><Stat title="Architecturally encapsulated" value={rounded[0]} format="percent" /><Stat title="System-defined (including rules and skills)" value={rounded[0]+rounded[1]} format="percent" /><Stat title="Agent or designer" value={rounded[2]} format="percent" /></Grid>
      <Stack align="start"><Button variant="secondary" icon="restart_alt" onClick={() => { setMaturity(66.7); setFamiliarity(100); setCategory(0) }}>Reset explorer</Button></Stack>
    </Stack></Card>
    <Grid columns={{xs:1,lg:2}} gap="lg">
      <Comparison title="Impact of design system maturity" description={`Project familiarity held at ${fmt(familiarity)}.`} rows={maturityRows} labels={maturityLabels} selected={anchors.findIndex(a => Math.abs(a-maturity)<0.001)} onSelect={i => setMaturity(anchors[i])} />
      <Comparison title="Impact of project familiarity" description={`System maturity held at ${fmt(maturity)}.`} rows={familiarityRows} labels={[...familiarityLabels].reverse()} selected={anchors.findIndex(a => Math.abs(a-familiarity)<0.001) < 0 ? -1 : 3-anchors.findIndex(a => Math.abs(a-familiarity)<0.001)} onSelect={i => setFamiliarity(anchors[3-i])} />
    </Grid>
    <Stack gap="sm"><Heading as="h3" size="lg">The decision landscape</Heading><Paragraph>The position moves continuously with the sliders. The four regions describe opportunities, not boundaries or measured results.</Paragraph><Landscape maturity={maturity} familiarity={familiarity} /></Stack>
    <Stack gap="sm"><Heading as="h3" size="lg">Try a project scenario</Heading><Paragraph>Choose a scenario to move project familiarity. Its available reuse also depends on the system maturity above.</Paragraph><Grid columns={{xs:1,md:2}} gap="sm">{scenarios.map((scenario,i) => <Accordion key={scenario.title} label={scenario.title} open={fi===i} onChange={open => { if(open) setFamiliarity(anchors[i]) }}><Stack gap="xs"><Paragraph><strong>Task:</strong> {scenario.task}</Paragraph><Paragraph><strong>Available reuse:</strong> {maturity < 100/6 ? 'Instructions and guidance only; no maintained reusable implementation is assumed.' : maturity < 50 ? 'Foundational tokens and core components are available; reusable patterns and product-specific compositions are not assumed.' : scenario.assets}</Paragraph><Paragraph><strong>Still contextual:</strong> {scenario.decisions}</Paragraph></Stack></Accordion>)}</Grid></Stack>
  </Stack>
}
