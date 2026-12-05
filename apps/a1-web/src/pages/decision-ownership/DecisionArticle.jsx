import { Banner, Blockquote, Button, ButtonContainer, Card, DataTable, DefinitionList, Divider, Grid, Heading, List, ListItem, PageTitle, Paragraph, Section, Stack } from '@gtivr4/a1-design-system-react'
import { DecisionOwnershipExplorer } from './DecisionOwnershipExplorer.jsx'

const hierarchy = [
  ['01', 'Tokens', 'Foundational values', 'Brand colors and spacing', 'Implemented'],
  ['02', 'Components', 'Appearance and behavior', 'Button states and keyboard interaction', 'Implemented'],
  ['03', 'Patterns', 'Recurring compositions', 'Payment confirmation layout', 'Implemented'],
  ['04', 'Rules', 'Govern remaining decisions', 'One primary action per action group', 'Governed'],
  ['05', 'Skills', 'Guide repeatable reasoning', 'Discover and evaluate existing patterns', 'Guided'],
  ['06', 'Agent or designer', 'Resolve context', 'Task-specific content and composition', 'Contextual'],
  ['07', 'User or business', 'Establish intent', 'Business objectives and product scope', 'Human authority'],
]
const decisions = [
  ['Brand colors','Tokens','Brand requirements'], ['Button height and padding','Component','Tokens'], ['Button focus and hover states','Component','Tokens, accessibility rules'], ['Keyboard interaction','Component','Accessibility requirements'], ['Payment confirmation layout','Pattern','Components, rules'], ['Action placement','Pattern','Components, rules'], ['Loading indicator appearance','Component','Tokens'], ['Duplicate submission protection','Pattern or application logic','Components, rules'], ['Sentence case labels','Rule','Content standards'], ['Component discovery process','Skill','Components, rules'], ['Pattern selection','Agent','Patterns, rules, skills'], ['Supporting copy','Agent','Content rules, business requirements'], ['Payment processing policy','Business','Regulatory and operational requirements'], ['Payment amount and method selection','User','Available business-defined options'],
].map(([decision,owner,influence],i) => ({id:i,decision,owner,influence}))
const columns = [{key:'decision',label:'Decision'},{key:'owner',label:'Made by'},{key:'influence',label:'Influenced by'}]
function Prose({ title, children }) {
  return <Section as="section" padding="lg" contentWidth="sm"><Stack gap="md"><Heading as="h2" size="lg">{title}</Heading>{children}</Stack></Section>
}
export function DecisionArticle({ onNavigate }) {
  return <article>
    <PageTitle actions={[{kind:'link', label:'Read the short version', href:'/blog/design-systems-should-eliminate-decisions-short'}]} title="Design systems should eliminate decisions" description="Rethinking design system maturity in an era of AI-driven product development." breadcrumb={[{label:'Home',href:'/',onClick:e=>{e.preventDefault();onNavigate?.('home')}},{label:'Blog',href:'/blog',onClick:e=>{e.preventDefault();onNavigate?.('blog')}},{label:'Design systems should eliminate decisions'}]} />
    <Section padding="lg" contentWidth="sm"><Stack gap="md"><Paragraph size="sm" color="muted">Design systems / Artificial intelligence · Dec. 5, 2026</Paragraph><Blockquote variant="feature">A design system should reduce the number of decisions and implementations an agent needs to make, not simply improve the quality of the decisions it repeatedly makes.</Blockquote><Paragraph size="lg">The objective is not to eliminate decision-making. It is to eliminate decisions that have already been made.</Paragraph></Stack></Section>
    <Prose title="The problem with repeatedly making better decisions">
      <Paragraph>Give an agent detailed instructions for button colors, typography, padding, states, keyboard interaction, loading, accessibility and responsive behavior, and it may produce an excellent button. Ask it to use a maintained Button component and the first result may look the same.</Paragraph>
      <Paragraph>The difference is the relationship to the system. A component consumer can inherit fixes through the normal update process. A separate implementation must be found, revisited and tested again when the system changes. The same distinction matters to designers and developers; agents make the repeated decisions faster and at greater scale.</Paragraph>
      <Paragraph>A design.md file is valuable guidance. It can explain principles, identify the right components and help resolve context that code cannot express. By itself, it cannot create the shared behavior, update path or enforcement of a component-based system. Guidance and implementation work best together.</Paragraph>
    </Prose>
    <Section as="section" padding="lg" contentWidth="md" surface="raised"><Stack gap="md"><Heading as="h2" size="lg">The decision hierarchy</Heading><Paragraph>Place repeatable decisions where they can be inherited. Keep context and authority where they belong. This is a placement hierarchy, not an execution sequence: rules and skills can operate across several layers.</Paragraph><Stack gap="sm">{hierarchy.map(([n,name,responsibility,example,status]) => <Stack gap="sm" key={name}><Stack direction="row" gap="md" align="start" wrap><Paragraph size="sm" color="muted">{n}</Paragraph><Stack gap="xs" grow><Heading as="h3" size="sm">{name}</Heading><Paragraph size="sm">{responsibility} · {example}</Paragraph></Stack><Paragraph size="sm" color="muted">{status}</Paragraph></Stack><Divider space="none" /></Stack>)}</Stack><Paragraph>Move repeatable decisions upstream when practical, without closing off new ideas. A rule can define an obligation; a component, application or person still has to carry it out.</Paragraph></Stack></Section>
    <Section as="section" padding="lg" contentWidth="xl"><Stack gap="lg"><Heading as="h2" size="xl">Where does the decision live?</Heading><Paragraph>System maturity and project familiarity are independent. A familiar website can still be rebuilt from instructions; a new product can begin with strong shared foundations.</Paragraph><DecisionOwnershipExplorer /></Stack></Section>
    <Prose title="Who decides and who influences?">
      <Paragraph>Consider a payment confirmation. The example demonstrates an interface only; neither action initiates a payment. The layout is a composition of existing A1 components, not a claim that this particular composition is already a shipped payment pattern.</Paragraph>
      <Card><Stack gap="md"><Heading as="h3" size="md">Review your payment</Heading><DefinitionList items={[{label:'Payment amount',value:'$142.68'},{label:'Payment method',value:'Checking ending in 4821'},{label:'Payment date',value:'Today'}]} /><Banner status="info" title="Payment processing">Your payment is processed immediately.</Banner><ButtonContainer><Button variant="secondary" type="button">Cancel</Button><Button type="button">Pay $142.68</Button></ButtonContainer></Stack></Card>
      <Paragraph>Ownership identifies who or what makes the decision. Influence identifies inputs and constraints. A rule can require duplicate-submission protection, for example, while application logic implements it.</Paragraph>
    </Prose>
    <Section padding="md" contentWidth="lg"><DataTable caption="Decision ownership and influence" columns={columns} rows={decisions} defaultPageSize={25} mobileLayout="table" scrollable /></Section>
    <Prose title="Measuring maturity differently">
      <Paragraph>Component count, documentation completeness and visual consistency matter, but they do not show how much an agent or team must decide and build again. A stronger evaluation could track:</Paragraph>
      <List><ListItem>Repeatable decisions per generated experience and recurring choices that could be centralized.</ListItem><ListItem>UI consumed from maintained components, patterns and templates, and custom implementations created per experience.</ListItem><ListItem>Compliance without corrective intervention and improvements inherited without downstream reimplementation.</ListItem></List>
      <Paragraph>Controlled experiments could compare equivalent tasks, inspect the resulting code and decisions, and replace these hypothetical values with evidence. Decision count is distinct from implementation effort, token consumption, time, complexity and business impact; each needs its own measurement.</Paragraph>
    </Prose>
    <Prose title="Continuous system improvement">
      <Paragraph>Repeated contextual work can reveal where the system should evolve:</Paragraph><Paragraph><strong>Agent decision → Skill → Rule → Restricted configuration → Architectural encapsulation</strong></Paragraph><Paragraph>This is a possible progression, not a mandatory lifecycle. Some decisions should stay contextual, some belong in rules permanently, and others can move directly into components or patterns.</Paragraph>
      <List><ListItem>Encapsulate before instructing.</ListItem><ListItem>Reuse before generating.</ListItem><ListItem>Enforce before recommending.</ListItem><ListItem>Configure before customizing.</ListItem><ListItem>Centralize repeatable decisions.</ListItem><ListItem>Preserve flexibility for genuinely contextual decisions.</ListItem></List><Divider /><Blockquote variant="feature">The measure of an intelligent design system is not how intelligently an agent can recreate an experience. It is how little intelligence the agent needs to expend recreating decisions the organization has already made.</Blockquote>
    </Prose>
  </article>
}
