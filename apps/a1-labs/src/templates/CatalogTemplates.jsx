import React from 'react'
import { Button, Card, Figure, Grid, GridItem, Heading, Icon, MessageBadge, Paragraph, Stack } from '@gtivr4/a1-design-system-react'
import { TemplateHeader } from './TemplateHeader.jsx'
import { TemplateSection as Section } from './TemplateSection.jsx'
import './templates.css'

const imageUrl = (id, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`

function HeroCopy({ entry, centered = false }) {
  return <Stack gap={24} align={centered ? 'center' : 'start'} className={centered ? 'a1-template__center' : undefined}>
    <MessageBadge status="info" subtle icon={null}>{entry.eyebrow}</MessageBadge>
    <Heading as="h1" type="display" size={{xs:'xl',lg:'jumbo'}} textWrap="balance" align={centered ? 'center' : 'start'}>{entry.heading}</Heading>
    <Paragraph size="lg">{entry.intro}</Paragraph>
    <Stack direction="row" gap={12} wrap justify={centered ? 'center' : 'start'}><Button as="a" href="#explore" size="lg" icon="arrow_forward" iconPosition="end">{entry.primary}</Button><Button as="a" href="#about" size="lg" variant="secondary">About this example</Button></Stack>
  </Stack>
}
function ProductPreview({ entry }) {
  if (entry.layout === 'docs' || entry.layout === 'journal') return <Card><Stack gap={24}>
    <Paragraph size="sm" weight="semibold">{entry.layout === 'docs' ? 'EXAMPLE REQUEST' : 'FIELD NOTES'}</Paragraph>
    <Heading as="h2" size="md">{entry.layout === 'docs' ? 'A simple starting point' : 'Make a little space to think.'}</Heading>
    <Paragraph color="muted">{entry.layout === 'docs' ? 'Example only: replace this with your own project setup and API details.' : 'Questions, observations and work in progress, gathered in one place.'}</Paragraph>
    {entry.layout === 'docs' && <Card surface="info"><code>npm install example-toolkit</code></Card>}
  </Stack></Card>
  return <Card><Stack gap={24}><Stack direction="row" justify="between" wrap><Heading as="h2" size="md">Example workspace</Heading><MessageBadge status="info" subtle icon={null}>Sample data</MessageBadge></Stack>
    <Card surface="accent"><Stack gap={8}><Paragraph>At a glance</Paragraph><Heading as="p" type="display" size="md">A little more clarity.</Heading><Paragraph>Make room for what matters.</Paragraph></Stack></Card>
    <Grid columns={{xs:1,sm:2}} gap={16}><Card><Paragraph>Plans and progress</Paragraph></Card><Card><Paragraph>Ideas to revisit</Paragraph></Card></Grid>
  </Stack></Card>
}
function CatalogHero({ entry }) {
  const photo = entry.image && <Figure src={imageUrl(entry.image)} alt={entry.alt} aspectRatio="4:3" radius="lg" />
  if (entry.layout === 'immersive') return <Section templateSlot={0} height="hero" padding={{xs:'md',lg:'lg'}} contentWidth="xl" backgroundImage={imageUrl(entry.image, 1800)} backgroundOverlay="darken" backgroundOverlayStrength="lg" inverse style={{ backgroundColor:'var(--component-section-background-overlay-darken)', '--semantic-color-text-default':'var(--base-color-neutral-0)' }}><div className="a1-service-template__hero-copy"><HeroCopy entry={entry} /></div></Section>
  if (entry.layout === 'center') return <Section templateSlot={0} padding={{xs:'md',lg:'lg'}} contentWidth="lg" align="center" gradient="accent" gradientPosition="top"><Stack gap={40}><HeroCopy entry={entry} centered /><ProductPreview entry={entry} /></Stack></Section>
  if (entry.layout === 'docs') return <Section templateSlot={0} padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:4}} gap={40} alignItems="start">
    <Card><nav aria-label="Guide contents"><Stack gap={16}><Heading as="h2" size="sm">In this guide</Heading><a href="#explore">Getting started</a><a href="#about">A closer look</a></Stack></nav></Card>
    <GridItem span={{xs:1,md:3}}><Stack gap={32}><HeroCopy entry={entry} /><ProductPreview entry={entry} /></Stack></GridItem>
  </Grid></Section>
  return <Section templateSlot={0} padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:2}} gap={64} alignItems="center">
    {entry.layout === 'editorial' && photo}
    <HeroCopy entry={entry} />
    {entry.layout !== 'editorial' && (entry.layout === 'product' || entry.layout === 'journal' ? <ProductPreview entry={entry} /> : photo)}
  </Grid></Section>
}
function ContentCards({ entry }) {
  const icons = ['explore', 'lightbulb', 'groups']
  return <Grid columns={{xs:1,sm:2,lg:3}} gap={24}>{entry.cards.map(([title, description], index) => <Card key={title} icon={icons[index]}><Stack gap={12}><Heading as="h3" size="md">{title}</Heading><Paragraph color="muted">{description}</Paragraph></Stack></Card>)}</Grid>
}
export function CatalogTemplate({ entry }) {
  return <div className="a1-template a1-catalog-template" id="top">
    <TemplateHeader brand={`✦ ${entry.title}`} links={[[entry.navLabel || 'Explore', '#explore'], ['About', '#about'], ['Contact', '#contact']]} action={[entry.primary, '#explore']} />
    <main>
      <CatalogHero entry={entry} />
      <Section templateSlot={1} id="explore" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><Stack gap={12}><Paragraph color="accent" size="sm" weight="semibold">{entry.category.toUpperCase()}</Paragraph><Heading as="h2" type="display" size="lg">{entry.section}</Heading><Paragraph>{entry.sectionIntro}</Paragraph></Stack><ContentCards entry={entry} /></Stack></Section>
      <Section templateSlot={2} id="about" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:2}} gap={64} alignItems="center"><Stack gap={24} align="start"><Heading as="h2" type="display" size="lg">{entry.story}</Heading><Paragraph size="lg">{entry.detail}</Paragraph><Button as="a" href="#contact" variant="secondary">Get in touch</Button></Stack>
        {entry.image ? <Figure src={imageUrl(entry.image)} alt="" aspectRatio="16:9" radius="lg" /> : <Card surface="info"><Stack gap={16}><Icon name="lightbulb" size="lg" /><Heading as="h3" size="md">A starting point for your ideas</Heading><Paragraph>Replace the sample information with content that fits your project.</Paragraph></Stack></Card>}
      </Grid></Section>
    </main>
    <footer className="a1-template__footer" id="contact"><Stack direction={{xs:'column',md:'row'}} gap={24} justify="between"><Stack gap={8}><Heading as="h2" size="md">{entry.title}</Heading><Paragraph>Sample content for an A1 template.</Paragraph><a href="mailto:hello@example.com">Contact →</a></Stack><a href="#top">Back to top ↑</a></Stack></footer>
  </div>
}
