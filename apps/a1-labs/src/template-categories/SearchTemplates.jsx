import { React, useState, Button, Card, Dialog, Grid, GridItem, Heading, Link, Paragraph, SearchField, SelectField, Section, Stack, TextField, Shell, Intro, Region, Columns, Summary } from './templateKit.jsx'

export const defaultLayout = 'filtered-search-list'
const places = [
  { id: 'riverside', name: 'Riverside Loop', type: 'Trail', area: 'East district', distance: '1.8 miles', access: 'Step-free', body: 'A level riverside path with wide views, picnic tables and frequent benches.' },
  { id: 'woodland', name: 'Woodland Discovery Center', type: 'Visitor center', area: 'North district', distance: '3.2 miles', access: 'Step-free', body: 'Local guides, nature exhibits and equipment loans at the edge of the woods.' },
  { id: 'hilltop', name: 'Hilltop Ridge', type: 'Trail', area: 'North district', distance: '4.6 miles', access: 'Steps on route', body: 'A steady climb through beech trees to an open viewpoint over the valley.' },
  { id: 'meadow', name: 'Meadow Community Garden', type: 'Garden', area: 'East district', distance: '2.1 miles', access: 'Step-free', body: 'Seasonal planting, volunteer sessions and a quiet courtyard open to everyone.' },
  { id: 'harbor', name: 'Harbor Nature Walk', type: 'Trail', area: 'West district', distance: '5.4 miles', access: 'Step-free', body: 'A sheltered boardwalk connecting the harbor to birdwatching hides.' },
]
function PlaceDetail({ place }) {
  return <Region title={place.name}><Paragraph>{place.body}</Paragraph><Summary items={[["Category", place.type], ['Area', place.area], ['Distance from town', place.distance], ['Access', place.access]]} /><Paragraph>Open daily from dawn until dusk. Bring drinking water and check local notices before setting out.</Paragraph></Region>
}
function PlaceMap({ results, onSelect }) {
  return <Region title="Explore the neighborhood"><svg className="a1-template-map" viewBox="0 0 640 480" role="img" aria-label="Illustrative neighborhood map with parks, a river and numbered place markers">
    <rect width="640" height="480" fill="var(--semantic-color-surface-panel)" />
    <path d="M0 170 Q160 90 280 240 T640 300" fill="none" stroke="var(--semantic-color-status-info-surface)" strokeWidth="65" />
    <path d="M70 0L160 480M380 0L450 480M0 100L640 100M0 370L640 370" stroke="var(--semantic-color-border-subtle)" strokeWidth="12" />
    <path d="M35 230h105v100H35zM400 155h150v100H400z" fill="var(--semantic-color-status-success-surface)" />
    {results.map((place, index) => <g key={place.id}><circle cx={100 + index * 105} cy={index % 2 ? 320 : 125} r="18" fill="var(--semantic-color-action-background)" /><text x={100 + index * 105} y={(index % 2 ? 320 : 125) + 5} textAnchor="middle" fill="var(--semantic-color-text-inverse)">{index + 1}</text></g>)}
  </svg><Paragraph size="sm" color="muted">Illustrative map · Select a place for details.</Paragraph><Stack direction="row" wrap gap="sm">{results.map((place, index) => <Button key={place.id} variant="secondary" size="sm" onClick={() => onSelect(place)}>{index + 1}. {place.name}</Button>)}</Stack></Region>
}
export function SearchTemplates({ layout = defaultLayout }) {
  const [query, setQuery] = useState('')
  const [type, setType] = useState('All places')
  const [area, setArea] = useState('All districts')
  const [sort, setSort] = useState('name')
  const [filtersOpen, setFiltersOpen] = useState(false)
  const [selected, setSelected] = useState(null)
  const [mapView, setMapView] = useState(false)
  const filtered = places.filter(place => `${place.name} ${place.body}`.toLowerCase().includes(query.toLowerCase()) && (type === 'All places' || place.type === type) && (area === 'All districts' || place.area === area))
    .sort((a, b) => sort === 'distance' ? parseFloat(a.distance) - parseFloat(b.distance) : a.name.localeCompare(b.name))
  const filters = <Stack gap="md" direction={layout === 'search-with-horizontal-filters' ? { xs: 'column', md: 'row' } : 'column'}><SelectField label="Place type" value={type} onChange={event => setType(event.target.value)}>{['All places', 'Trail', 'Visitor center', 'Garden'].map(value => <option key={value}>{value}</option>)}</SelectField><SelectField label="Area" value={area} onChange={event => setArea(event.target.value)}>{['All districts', 'North district', 'East district', 'West district'].map(value => <option key={value}>{value}</option>)}</SelectField><Button variant="secondary" onClick={() => { setType('All places'); setArea('All districts'); setQuery('') }}>Clear filters</Button></Stack>
  const search = <SearchField label="Search places" placeholder="Try riverside or garden" value={query} onChange={event => setQuery(event.target.value)} onClear={() => setQuery('')} />
  const grid = layout === 'filtered-search-grid'
  const results = <Stack gap="md"><Stack direction="row" justify="between" align="center" gap="md" wrap><Paragraph role="status">{filtered.length} {filtered.length === 1 ? 'place' : 'places'} found</Paragraph><SelectField label="Sort by" size="compact" value={sort} onChange={event => setSort(event.target.value)}><option value="name">Name</option><option value="distance">Nearest first</option></SelectField></Stack>{filtered.length ? <Grid columns={grid ? { xs: 1, sm: 2, lg: 3 } : 1} gap="md">{filtered.map(place => <GridItem key={place.id}><Card as="article"><Stack gap="sm"><Heading as="h2" size="md">{place.name}</Heading><Paragraph>{place.body}</Paragraph><Paragraph size="sm">{place.distance} away · {place.access}</Paragraph><Button variant="secondary" size="sm" onClick={() => setSelected(place)}>View {place.name}</Button></Stack></Card></GridItem>)}</Grid> : <Paragraph>No places match these filters. Try another search or clear the filters.</Paragraph>}</Stack>
  const sidebar = ['filtered-search-list', 'filtered-search-grid', 'search-with-detail-preview'].includes(layout)
  return <Shell brand="Northstar Places"><Section padding="md" contentWidth={layout === 'simple-search-results' || layout === 'search-landing-page' ? 'sm' : 'xl'} gap="lg">
    <Intro title={layout === 'search-landing-page' ? 'Where would you like to go?' : 'Find your next place'}>Explore trails, gardens and visitor centers close to home.</Intro>
    {search}
    {layout === 'search-landing-page' && <Region title="Popular searches"><Stack direction="row" wrap gap="sm">{['river', 'garden', 'woodland'].map(value => <Button variant="secondary" key={value} onClick={() => setQuery(value)}>{value}</Button>)}</Stack></Region>}
    {sidebar && <div className="a1-template-mobile"><Button variant="secondary" onClick={() => setFiltersOpen(true)}>Filters</Button></div>}
    {layout === 'search-with-horizontal-filters' && <Section padding="none">{filters}</Section>}
    {layout === 'advanced-search' && <Section surface="panel" padding="sm" gap="md"><Heading as="h2" size="md">Refine your search</Heading><Columns>{filters}<Region title="Search tips"><Paragraph>Combine a keyword with a place type and district. Leave a filter on “All” to include every option.</Paragraph></Region></Columns></Section>}
    {sidebar ? <div className={layout === 'search-with-detail-preview' ? 'a1-template-search-detail' : 'a1-template-search-columns'}><div className="a1-template-desktop">{filters}</div><div className={selected && layout === 'search-with-detail-preview' ? 'a1-template-desktop' : undefined}>{results}</div>{layout === 'search-with-detail-preview' && <div className="a1-template-desktop"><Section surface="panel" padding="sm">{selected ? <PlaceDetail place={selected} /> : <Region title="Take a closer look"><Paragraph>Select a result to read about access, facilities and opening hours.</Paragraph></Region>}</Section></div>}</div>
      : layout === 'map-based-search' ? <><div className="a1-template-mobile"><Button variant="secondary" onClick={() => setMapView(value => !value)}>{mapView ? 'Show list' : 'Show map'}</Button></div><div className="a1-template-desktop"><Columns>{results}<PlaceMap results={filtered} onSelect={setSelected} /></Columns></div><div className="a1-template-mobile">{mapView ? <PlaceMap results={filtered} onSelect={setSelected} /> : results}</div></> : results}
    <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filters" footer={<Button onClick={() => setFiltersOpen(false)}>Show results</Button>}>{filters}</Dialog>
    {layout === 'search-with-detail-preview' ? selected && <div className="a1-template-mobile"><AccordionDetail place={selected} onClose={() => setSelected(null)} /></div> : <Dialog open={Boolean(selected)} onClose={() => setSelected(null)} title="Place details">{selected && <PlaceDetail place={selected} />}</Dialog>}
  </Section></Shell>
}
function AccordionDetail({ place, onClose }) {
  return <Section surface="panel" padding="sm" gap="md"><Button variant="secondary" onClick={onClose}>Close details</Button><PlaceDetail place={place} /></Section>
}
