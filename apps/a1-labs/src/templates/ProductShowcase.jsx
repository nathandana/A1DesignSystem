import React from 'react'
import { Button, Grid, Heading, Paragraph, Stack } from '@gtivr4/a1-design-system-react'
import './templates.css'
import { TemplateSection as Section } from './TemplateSection.jsx'
import { TemplateHeader } from './TemplateHeader.jsx'

const photography = {
  laptop: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?auto=format&fit=crop&w=1800&q=80',
  headphones: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1800&q=80',
  camera: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=1800&q=80',
  watch: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?auto=format&fit=crop&w=1000&q=80',
  workspace: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?auto=format&fit=crop&w=1000&q=80',
}

function ShowcaseTile({ id, title, description, image, inverse = false, first = false, compact = false, templateSlot = 0 }) {
  return <Section templateSlot={templateSlot} id={id} as="section" padding="none" height="hero" backgroundImage={image} backgroundOverlay={inverse ? 'darken' : 'lighten'} backgroundOverlayStrength="lg" inverse={inverse}
    style={{ backgroundColor: inverse ? 'var(--component-section-background-overlay-darken)' : 'var(--component-section-background-overlay-lighten)', '--semantic-color-text-default': inverse ? 'var(--base-color-neutral-0)' : 'var(--base-color-neutral-900)' }} className="a1-showcase__tile">
    <Stack gap={24} align="center" className="a1-showcase__copy">
      <Heading as={first ? 'h1' : 'h2'} type="display" size={compact ? 'md' : 'xl'} align="center" textWrap="balance">{title}</Heading>
      <Paragraph size="lg">{description}</Paragraph>
      <Stack direction="row" gap={12} wrap justify="center">
        <Button as="a" href="#collection">Explore the collection</Button>
        <Button as="a" href="#approach" variant="secondary">Our approach</Button>
      </Stack>
    </Stack>
  </Section>
}

export function ProductShowcase() {
  return <div className="a1-template a1-showcase" id="top">
    <TemplateHeader brand="◒ Forma" links={[["Collection",'#collection'],["Sound",'#sound'],["Stories",'#stories'],["About",'#approach']]} action={["Explore",'#collection']} />
    <main><Stack gap={12}>
      <ShowcaseTile first inverse id="collection" title="Make space for more." description="Thoughtful tools for the things you love to do." image={photography.laptop} />
      <ShowcaseTile templateSlot={1} id="sound" title="Sound, beautifully simple." description="A little more room to listen." image={photography.headphones} />
      <ShowcaseTile templateSlot={2} inverse id="stories" title="See the everyday differently." description="Make every moment worth keeping." image={photography.camera} />
      <div className="a1-showcase__grid"><Grid columns={{xs:1,md:2}} gap={12}>
        <ShowcaseTile templateSlot={3} compact title="Time well spent." description="The details that make a day yours." image={photography.watch} />
        <ShowcaseTile templateSlot={4} compact inverse id="approach" title="Designed for real life." description="Considered design for every day." image={photography.workspace} />
      </Grid></div>
    </Stack></main>
    <footer className="a1-template__footer"><Stack direction={{xs:'column',md:'row'}} gap={24} justify="between"><Stack gap={8}><Heading as="h2" size="md">Forma</Heading><Paragraph>Thoughtful design for everyday life.</Paragraph></Stack><a href="#top">Back to top ↑</a></Stack></footer>
  </div>
}
