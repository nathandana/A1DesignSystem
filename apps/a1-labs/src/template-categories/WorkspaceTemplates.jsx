import { React, useState, Button, Card, Dialog, Heading, Paragraph, Section, Stack, TextField, TextareaField, SelectField, SideNav, Shell, Region, Summary } from './templateKit.jsx'

export const defaultLayout = 'two-panel-equal-width'
const initialTasks = [
  { id: 1, title: 'Confirm the meeting point', owner: 'Alex', stage: 'To do' },
  { id: 2, title: 'Prepare trail maps', owner: 'Sam', stage: 'In progress' },
  { id: 3, title: 'Check the accessible route', owner: 'Priya', stage: 'In progress' },
  { id: 4, title: 'Book volunteer guides', owner: 'Jordan', stage: 'Done' },
  { id: 5, title: 'Send visitor information', owner: 'Alex', stage: 'To do' },
]
function Inspector() {
  return <Region title="Visit properties"><Summary items={[["Owner", 'Alex Morgan'], ['Status', 'Draft'], ['Last edited', 'Today, 10:42 a.m.']]} /><TextField label="Document title" defaultValue="Riverside group visit" /><SelectField label="Visibility"><option>Visitor team</option><option>Everyone in the group</option><option>Only me</option></SelectField></Region>
}
function Canvas() {
  return <Region title="Visit plan"><Paragraph>Follow the visitor journey from arrival to the end of the walk.</Paragraph><svg className="a1-template-map" viewBox="0 0 800 440" role="img" aria-label="Visit plan: arrive at the center, follow the riverside trail, stop at the picnic area, then return to the center.">
    <path d="M190 100H610V320H190Z" fill="none" stroke="var(--semantic-color-border-strong)" strokeWidth="2" strokeDasharray="8 6" />
    {[['Visitor center', 50, 50], ['Riverside trail', 470, 50], ['Return and reflect', 50, 270], ['Picnic area', 470, 270]].map(([label, x, y]) => <g key={label}><rect x={x} y={y} width="280" height="100" rx="12" fill="var(--semantic-color-surface-panel)" stroke="var(--semantic-color-border-subtle)" /><text x={x + 140} y={y + 55} textAnchor="middle" fill="var(--semantic-color-text-default)">{label}</text></g>)}
  </svg></Region>
}
export function WorkspaceTemplates({ layout = defaultLayout }) {
  const [document, setDocument] = useState('Visit overview')
  const [text, setText] = useState('Welcome to Riverside Park.\n\nMeet your guide at the visitor center at 10 a.m. We will take the level riverside path, pause at the bird hide and finish with time for a picnic.\n\nBring a water bottle and a light waterproof jacket. The walk takes about two hours, including breaks.')
  const [navigation, setNavigation] = useState(true)
  const [mobilePanel, setMobilePanel] = useState(null)
  const [inspector, setInspector] = useState(['three-panel', 'collapsible-panel-workspace'].includes(layout))
  const [saved, setSaved] = useState(false)
  const [tasks, setTasks] = useState(initialTasks)
  const isDrawer = layout === 'contextual-drawer-workspace'
  const isThree = ['three-panel', 'collapsible-panel-workspace'].includes(layout)
  const nav = <Section as="nav" aria-label="Visit documents" padding="sm" surface="panel" gap="md"><Heading as="h2" size="sm">Visit documents</Heading>{['Visit overview', 'Access checklist', 'Meeting instructions'].map(title => <Button key={title} variant={document === title ? 'primary' : 'secondary'} onClick={() => setDocument(title)}>{title}</Button>)}</Section>
  const editor = <Section padding="sm" gap="md"><Heading as="h2" size="md">{document}</Heading>{document === 'Visit overview' ? <TextareaField label="Visit overview text" rows={14} value={text} onChange={event => { setText(event.target.value); setSaved(false) }} /> : document === 'Access checklist' ? <Region title="Before the group arrives"><Paragraph>Check the east gate is open, accessible parking is available and the route is clear of temporary obstructions.</Paragraph><Paragraph>Keep a spare route map at reception and confirm that the accessible restroom is unlocked.</Paragraph></Region> : <Region title="Where to meet"><Paragraph>Visitor center reception, Riverside Park. Arrive at 9:45 a.m. so the group can set off together at 10 a.m.</Paragraph></Region>}</Section>
  const preview = <Section padding="sm" surface="panel" gap="md"><Heading as="h2" size="md">Visitor preview</Heading>{text.split('\n\n').map((paragraph, index) => <Paragraph key={index}>{paragraph}</Paragraph>)}</Section>
  return <Shell brand="Northstar Workspace" workspace aside={isDrawer && inspector ? <SideNav placement="end" open onClose={() => setInspector(false)} collapseButtonPlacement="none"><Section padding="sm"><Inspector /></Section></SideNav> : undefined}>
    <Section as="div" padding="sm" borderSize="xs" borderSides={['bottom']}>
      <Stack direction="row" justify="between" align="center" gap="sm" wrap>
        <Heading as="h1" size="md">Riverside group visit</Heading>
        <Stack direction="row" wrap gap="sm">
          {layout === 'collapsible-panel-workspace' && <div className="a1-template-doc-nav-desktop"><Button variant="secondary" onClick={() => setNavigation(value => !value)}>{navigation ? 'Hide documents' : 'Show documents'}</Button></div>}
          {isThree && <><div className="a1-template-doc-nav-mobile"><Button variant="secondary" onClick={() => setMobilePanel('documents')}>Documents</Button></div><div className="a1-template-mobile"><Button variant="secondary" onClick={() => setMobilePanel('properties')}>Properties</Button></div><div className="a1-template-desktop"><Button variant="secondary" onClick={() => setInspector(value => !value)}>{inspector ? 'Hide properties' : 'Show properties'}</Button></div></>}
          {(isDrawer || layout === 'full-screen-workspace') && <Button variant="secondary" onClick={() => setInspector(value => !value)}>{inspector ? 'Hide properties' : 'Show properties'}</Button>}
          <Button onClick={() => setSaved(true)}>Save</Button>{saved && <Paragraph size="sm" role="status">Saved locally</Paragraph>}
        </Stack>
      </Stack>
    </Section>
    {layout === 'kanban-board' ? <div className="a1-template-kanban">{['To do', 'In progress', 'Done'].map(stage => <Section key={stage} padding="sm" surface="panel" gap="md"><Heading as="h2" size="md">{stage} · {tasks.filter(task => task.stage === stage).length}</Heading>{tasks.filter(task => task.stage === stage).map(task => <Card key={task.id}><Stack gap="sm"><Heading as="h3" size="sm">{task.title}</Heading><Paragraph size="sm">Assigned to {task.owner}</Paragraph><SelectField label={`Stage for ${task.title}`} size="compact" value={task.stage} onChange={event => setTasks(current => current.map(item => item.id === task.id ? { ...item, stage: event.target.value } : item))}>{['To do', 'In progress', 'Done'].map(value => <option key={value}>{value}</option>)}</SelectField></Stack></Card>)}</Section>)}</div>
      : <div className={`a1-template-workspace__panels${layout === 'two-panel-asymmetric' ? ' a1-template-workspace__panels--asymmetric' : isThree ? ' a1-template-workspace__panels--three' : ''}`}>
        {layout === 'two-panel-equal-width' ? <>{editor}{preview}</> : layout === 'two-panel-asymmetric' ? <>{nav}{editor}</> : isThree ? <>{navigation && <div className="a1-template-workspace__support a1-template-doc-nav-desktop">{nav}</div>}{editor}{inspector && <Section className="a1-template-workspace__support a1-template-workspace__inspector" padding="sm" surface="panel"><Inspector /></Section>}</> : layout === 'full-screen-workspace' ? <><Section padding="md"><Canvas /></Section>{inspector && <Section padding="sm" surface="panel"><Inspector /></Section>}</> : editor}
      </div>}
    <Dialog open={Boolean(mobilePanel)} onClose={() => setMobilePanel(null)} title={mobilePanel === 'documents' ? 'Visit documents' : 'Visit properties'}>{mobilePanel === 'documents' ? nav : <Inspector />}</Dialog>
  </Shell>
}
