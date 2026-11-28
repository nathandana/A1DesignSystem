import { FeatureOverview } from './FeatureOverview.jsx'
import { PageTitle } from '@gtivr4/a1-design-system-react'
import { ActionBillboard } from '../billboard-actions/ActionBillboard.jsx'
import { React, useState, Banner, Button, Card, Grid, GridItem, Heading, Link, Stat, Paragraph, Section, SectionSeparator, Stack, Shell, Intro, Region, Photo, ResourceCards } from './templateKit.jsx'

export const defaultLayout = 'homepage'
function Hero() {
  return <Section surface="panel" padding={{ xs: 'sm', lg: 'lg' }} contentWidth="xl"><Grid columns={{ xs: 1, md: 2 }} gap="xl" alignItems="center"><Stack gap="lg"><Heading as="h1" type="display" size={{ xs: 'xl', lg: 'xxl' }} textWrap="balance">A little closer to the outdoors.</Heading><Paragraph size={{ xs: 'md', lg: 'lg' }}>Discover local walks, welcoming places and small adventures worth making time for.</Paragraph><div><Button as="a" href="#discover" size="lg" icon="arrow_forward" iconPosition="end">Explore places to go</Button></div><Paragraph size="sm" color="muted">Free guides. Local knowledge. A pace that suits you.</Paragraph></Stack><Photo /></Grid></Section>
}
function HomeBillboard() {
  return <Section inverse padding="none"><ActionBillboard tone="neutral" title="A little closer to the outdoors." description="Discover local walks, welcoming places and small adventures worth making time for." features={[{ id: 'guides', icon: 'map', label: 'Free guides' }, { id: 'local', icon: 'groups', label: 'Local knowledge' }, { id: 'pace', icon: 'hiking', label: 'A pace that suits you' }]} panelTitle="Find your next good day" panelDescription="Start with a guide or learn more about our community." actions={[{ id: 'discover', icon: 'explore', title: 'Explore places to go', description: 'Find walks, day trips and family adventures.', href: '#discover' }, { id: 'community', icon: 'groups', title: 'Meet the community', description: 'See the people and routes behind Northstar.', href: '#community' }]} /></Section>
}
const guideCards = [
  { id: 'access', title: 'Access and facilities', icon: 'accessible', body: 'Find step-free routes, parking and facilities before your visit.' },
  { id: 'family', title: 'Family adventures', icon: 'family_restroom', body: 'Discover easy outings and activities for children of all ages.' },
  { id: 'food', title: 'Food and picnics', icon: 'restaurant', body: 'Plan a picnic or find a welcoming place to eat nearby.' },
  { id: 'guides', title: 'Guided walks', icon: 'groups', body: 'Meet local guides and explore at a relaxed, welcoming pace.' },
  { id: 'nature', title: 'Nature and wildlife', icon: 'forest', body: 'Learn what to look for in local habitats throughout the year.' },
  { id: 'routes', title: 'Routes and trails', icon: 'hiking', body: 'Compare walks by distance, terrain and the time you have.' },
  { id: 'travel', title: 'Travel and parking', icon: 'directions_bus', body: 'Find practical ways to reach your destination and get around.' },
  { id: 'weather', title: 'Weather and safety', icon: 'cloud', body: 'Prepare for changing conditions and enjoy your day safely.' },
]
function GriddedCards() {
  const [selected, setSelected] = useState(null)
  return <><PageTitle title="Explore the outdoors" description="Practical guides and local knowledge for planning a day outside." contentWidth="xl" /><Section padding="sm" contentWidth="xl" aria-labelledby="guide-grid-heading"><Stack gap="lg"><Stack gap="sm"><Heading as="h2" id="guide-grid-heading" type="display" size={{ xs: 'lg', md: 'xl' }}>Start with what matters to you.</Heading><Paragraph size="sm" color="muted">Explore routes, facilities and advice to make your next outing a good one.</Paragraph></Stack><Grid columns={{ xs: 1, sm: 2, lg: 4 }} gap="md">{guideCards.map(item => <Card key={item.id} variant="navigation" href="#guide-detail" icon={item.icon} onClick={() => setSelected(item)}><Stack gap="xs"><Heading as="h3" size="md">{item.title}</Heading><Paragraph size="sm" color="muted">{item.body}</Paragraph></Stack></Card>)}</Grid><Section id="guide-detail" padding="none" tabIndex={-1} aria-live="polite">{selected && <Stack gap="sm"><Heading as="h2" size="md">{selected.title}</Heading><Paragraph>{selected.body}</Paragraph><Paragraph>Check local information before setting out and choose the option that works best for your group.</Paragraph></Stack>}</Section></Stack></Section></>
}
export function LandingTemplates({ layout = defaultLayout }) {
  return <Shell brand="Northstar Outdoors">
    {layout === 'homepage' && <HomeBillboard />}
    {layout === 'gridded-cards' && <GriddedCards />}
    {layout === 'feature-overview' && <FeatureOverview />}
    {layout === 'hero-landing-page' && <Hero />}
    {layout === 'service-update-landing' && <>
      <Banner variant="system" status="info" title="Visitor center improvements" action={<Link href="#update-details">View update</Link>}>The Riverside visitor center is open while improvements are underway.</Banner>
      <Section inverse padding="lg" height="hero" contentWidth="md" gap="lg" align="center" gradient="accent" gradientPosition="center"><Stack gap="xs" align="center"><Heading as="h1" type="display" size={{ xs: "xl", md: "xxl", lg: "xJumbo" }} align="center" textWrap="balance">A better welcome</Heading><Heading as="p" type="display" size={{ xs: "lg", md: "xl", lg: "xxl" }} align="center" textWrap="balance">at Riverside</Heading></Stack><Paragraph size={{ xs: "md", md: "lg" }} align="center">We are making the visitor center easier to use while keeping the park open for everyone.</Paragraph></Section>
      <Section id="update-details" padding="md" contentWidth="xl" surface="panel" gap="md"><Heading as="h2" size="lg">Plan your visit</Heading><Paragraph>Trails and accessible parking remain open. The visitor desk has moved to the temporary entrance beside the east gate.</Paragraph><Paragraph>Allow a little extra time to find the entrance and look for signs when you arrive. Our volunteer team can help with maps and route advice.</Paragraph></Section>
    </>}
    {layout === 'event-landing' && <>
      <Section surface="raised" gap="sm" contentWidth="xs" align="center" gradient="highlight" gradientPosition="top"><Intro align="center" title="Community walk at Riverside">Meet your neighbors and explore the riverside at a relaxed pace with a local guide.</Intro><Banner variant="calendar" date={{ month: 'Dec', day: '12' }} eyebrow="Community event" title="Riverside morning walk" action={<Link href="#event-details">Event details</Link>}>Saturday, 10 a.m.–noon · Meet at the visitor center</Banner></Section>
      <SectionSeparator topSurface="raised" bottomSurface="panel" />
      <Section id="event-details" padding="md" contentWidth="xl" surface="panel"><Grid columns={{ xs: 1, md: 2 }} gap="lg" alignItems="center"><Stack gap="md"><Heading as="h2" size="lg">What to expect</Heading><Paragraph>Join a volunteer guide for a gentle walk with stops to look at the river and its wildlife. No previous experience is needed.</Paragraph><Paragraph>The route is step-free, with opportunities to rest. Bring water and dress for the weather.</Paragraph></Stack><Photo forest /></Grid></Section>
      <SectionSeparator topSurface="panel" bottomSurface="page" />
    </>}
    {layout === 'visitor-information-landing' && <>
      <Section padding="md" contentWidth="xl" gap="lg"><Intro title="Make the most of your visit">Practical information for a relaxed day outdoors, from arrival to the walk home.</Intro><Banner status="info" title="Check conditions before you travel" action={<Link href="#visitor-guidance">Read visitor guidance</Link>}>Weather and seasonal work can affect access to some routes.</Banner><Photo /></Section>
      <Section id="visitor-guidance" padding="md" contentWidth="xl" surface="panel" gap="lg"><Heading as="h2" size="lg">Before you set out</Heading><Grid columns={{ xs: 1, md: 3 }} gap="md">{[['Getting here', 'Plan your journey and check parking or local transit options before leaving.'], ['Choosing a route', 'Compare distance, terrain and access information to find a route that suits your group.'], ['What to bring', 'Pack water, suitable footwear and a layer for changing weather.']].map(([title, body]) => <GridItem key={title}><Card as="article"><Stack gap="sm"><Heading as="h3" size="md">{title}</Heading><Paragraph>{body}</Paragraph></Stack></Card></GridItem>)}</Grid></Section>
    </>}
    {!['gridded-cards', 'feature-overview'].includes(layout) && <Section id="discover" padding="md" contentWidth="xl" gap="lg"><Region title="Start with something you enjoy"><ResourceCards limit={3} /></Region></Section>}
    {layout === 'homepage' && <>
      <Section id="community" padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl" surface="panel" gap="xl">
        <Grid columns={{ xs: 1, md: 2 }} gap="xl" alignItems="center">
          <Stack gap="md"><Heading as="h2" size="xl">Local knowledge. Open to everyone.</Heading><Paragraph size="lg">The best way to feel at home outdoors is to learn from people who know the place.</Paragraph><Paragraph>Northstar brings together local guides, volunteers and neighbors who share practical advice about the routes they walk. Find out where to start, what to expect and how to make the day work for your group.</Paragraph><Paragraph>Our guides include distance, terrain and access information so you can choose an outing with confidence. Community walks offer a welcoming first step if you would rather explore with others.</Paragraph><div><Button as="a" href="#ways-to-join" variant="secondary" icon="arrow_forward" iconPosition="end">Find ways to take part</Button></div></Stack>
          <Photo forest />
        </Grid>
        <Grid columns={{ xs: 1, sm: 3 }} gap="md"><GridItem><Card><Stat title="Routes to explore" value="120" /></Card></GridItem><GridItem><Card><Stat title="Volunteer guides" value="38" /></Card></GridItem><GridItem><Card><Stat title="Community walks each month" value="24" /></Card></GridItem></Grid>
      </Section>
      <Section id="ways-to-join" padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl" gap="lg"><Stack gap="sm"><Heading as="h2" size="xl">There is a place for you here.</Heading><Paragraph size="lg">Come for a quiet walk, meet your neighbors or share what you know.</Paragraph></Stack><Grid columns={{ xs: 1, md: 3 }} gap="md">{[
        ['Plan your own day', 'Choose a local route, check the practical details and head out at a pace that feels right.'],
        ['Walk with a group', 'Join a welcoming community walk with a volunteer guide and time to enjoy the surroundings.'],
        ['Share local knowledge', 'Help others discover a favorite place by sharing a route, a tip or your time as a volunteer.'],
      ].map(([title, body]) => <GridItem key={title}><Card as="article"><Stack gap="sm"><Heading as="h3" size="md">{title}</Heading><Paragraph>{body}</Paragraph></Stack></Card></GridItem>)}</Grid></Section>
      <Section padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl" inverse gap="md"><Heading as="h2" size="xl">Your next good day is closer than you think.</Heading><Paragraph size="lg">Find an idea that fits the time you have, whether it is an afternoon or a whole weekend.</Paragraph><div><Button as="a" href="#discover" size="lg" icon="arrow_forward" iconPosition="end">Explore places to go</Button></div></Section>
    </>}
  </Shell>
}
