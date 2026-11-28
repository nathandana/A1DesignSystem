import React from 'react'
import { ButtonContainer, Card, Figure, Grid, GridItem, Heading, Icon, Paragraph, Section, Stack } from '@gtivr4/a1-design-system-react'
import yosemite from '../../../../examples/portfolio/img/YosemiteTunnel.jpg'
import redwoods from '../../../../examples/portfolio/img/Redwood-Twins.jpg'
import cover from '../../../../examples/portfolio/img/DSC_5866-Edit.jpg'

// Each candidate makes a distinct composition choice; these are not formal patterns.
export const bannerVariations = [
  { id: 'split-portrait', label: 'variation01', type: 'split', aspect: '3:4', image: redwoods },
  { id: 'split-wide', label: 'variation02', type: 'split', aspect: '16:9', image: yosemite, reverse: true },
  { id: 'split-framed', label: 'variation03', type: 'split', aspect: '1:1', image: redwoods, framed: true, surface: 'accent' },
  { id: 'split-wide-copy', label: 'variation04', type: 'split', aspect: '4:3', image: yosemite, columns: 3, copySpan: 2 },
  { id: 'split-wide-image', label: 'variation05', type: 'split', aspect: '16:9', image: redwoods, columns: 3, imageSpan: 2, reverse: true },
  { id: 'image-card', label: 'imageCard', type: 'background', image: redwoods, card: true },
  { id: 'image-feature', label: 'variation10', type: 'background-feature', image: yosemite },
  { id: 'editorial-split', label: 'variation11', type: 'editorial', image: yosemite, mode: 'split' },
  { id: 'editorial-image', label: 'editorialImage', type: 'editorial', image: redwoods, mode: 'image' },
  { id: 'editorial-gallery', label: 'variation13', type: 'editorial', image: yosemite, mode: 'gallery' },
  { id: 'editorial-offset', label: 'variation14', type: 'editorial', image: redwoods, mode: 'offset' },
  { id: 'editorial-quote', label: 'variation15', type: 'editorial', image: yosemite, mode: 'quote' },
  { id: 'features-grid', label: 'variation16', type: 'features', mode: 'grid', surface: 'panel' },
  { id: 'features-stack', label: 'accentFeatures', type: 'features', mode: 'stack', surface: 'accent' },
  { id: 'features-aside', label: 'variation18', type: 'features', mode: 'aside', surface: 'page' },
  { id: 'features-cards', label: 'variation19', type: 'features', mode: 'cards', surface: 'panel' },
  { id: 'features-gallery', label: 'variation20', type: 'features', mode: 'gallery', surface: 'accent' },
]

function Intro({ title, description, eyebrow, children, actions, contentAlign = 'left' }) {
  return <Stack gap={24} style={{ textAlign: contentAlign }}>
    {eyebrow && <Paragraph size="sm" weight="semibold">{eyebrow}</Paragraph>}
    <Heading as="h2" type="display" size={{ xs: 'lg', lg: 'xl' }} textWrap="balance">{title}</Heading>
    {description && <Paragraph size={{ xs: 'md', lg: 'lg' }}>{description}</Paragraph>}
    {children}
    {actions && <ButtonContainer align={contentAlign === 'left' ? 'start' : contentAlign === 'right' ? 'end' : 'center'}>{actions}</ButtonContainer>}
  </Stack>
}

export function BannerVariant({ variant, title, description, eyebrow, children, actions, supporting, featureLabels, contentAlign, sectionProps }) {
  const intro = <Intro {...{ title, description, eyebrow, children, actions, contentAlign }} />
  const image = (src, aspect = '4:3') => <Figure src={src} alt="" aria-hidden aspectRatio={aspect} radius="lg" />
  const panel = <Card surface="accent"><Stack gap={16}><Icon name="auto_awesome" size="lg" /><Paragraph weight="bold">{supporting}</Paragraph></Stack></Card>
  const features = <Grid columns={{ xs: 1, md: 3 }} gap={16}>
    {['palette', 'widgets', 'auto_awesome'].map((icon, index) => <Card key={icon}><Stack gap={16}><Icon name={icon} size="lg" /><Paragraph weight="semibold">{featureLabels[index]}</Paragraph></Stack></Card>)}
  </Grid>
  const hero = { className: 'a1-banner-patterns-study', height: 'hero', padding: { xs: 'md', lg: 'lg' }, contentWidth: 'xl' }

  if (variant.type === 'split') {
    const text = variant.framed ? <Card>{intro}</Card> : intro
    const media = image(variant.image, variant.aspect)
    return <Section {...hero} surface={variant.surface || 'panel'} {...sectionProps}>
      <Grid columns={{ xs: 1, md: variant.columns || 2 }} gap={32} alignItems="center">
        {variant.reverse && <GridItem span={{ xs: 1, md: variant.imageSpan || 1 }}>{media}</GridItem>}
        <GridItem span={{ xs: 1, md: variant.copySpan || 1 }}>{text}</GridItem>
        {!variant.reverse && <GridItem span={{ xs: 1, md: variant.imageSpan || 1 }}>{media}</GridItem>}
      </Grid>
    </Section>
  }
  if (variant.type === 'background' || variant.type === 'background-feature') {
    const content = intro
    return <Section {...hero} backgroundImage={variant.image} backgroundOverlay="darken" backgroundOverlayStrength="lg" inverse
      style={{ backgroundColor: 'var(--component-section-background-overlay-darken)', '--semantic-color-text-default': 'var(--base-color-neutral-0)' }} {...sectionProps}>
      {variant.type === 'background-feature' ? <Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">{content}{panel}</Grid>
        : variant.card && contentAlign === 'center' ? <Section padding="none" contentWidth="md"><Card surface="accent">{content}</Card></Section>
        : variant.card ? <Grid columns={{ xs: 1, md: 2 }} gap={24} alignItems="center">
          {contentAlign === 'right' && <div aria-hidden="true" />}
          <Card surface="accent">{content}</Card>
        </Grid> : contentAlign === 'right' ? <Grid columns={{ xs: 1, md: 2 }} gap={24} alignItems="center"><div aria-hidden="true" />{content}</Grid> : content}
    </Section>
  }
  if (variant.type === 'editorial') {
    if (variant.mode === 'split') return <Section {...hero} surface="page" {...sectionProps}><Stack gap={40}>
      <Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center"><Heading as="h2" type="display" size={{ xs: 'lg', lg: 'xl' }} align={contentAlign}>{title}</Heading><Stack gap={24} style={{ textAlign: contentAlign }}><Paragraph size="lg">{description}</Paragraph>{children}{actions && <ButtonContainer align={contentAlign === 'left' ? 'start' : contentAlign === 'right' ? 'end' : 'center'}>{actions}</ButtonContainer>}</Stack></Grid>
      {image(variant.image, '21:9')}
    </Stack></Section>
    if (variant.mode === 'image') return <Section {...hero} surface="accent" {...sectionProps}><Stack gap={32}><Intro {...{ title, description, eyebrow, children, actions, contentAlign }} />{image(variant.image, '21:9')}</Stack></Section>
    if (variant.mode === 'gallery') return <Section {...hero} surface="panel" {...sectionProps}><Stack gap={32}>{intro}<Grid columns={{ xs: 1, md: 3 }} gap={16}>{image(yosemite, '4:3')}{image(redwoods, '4:3')}{image(cover, '4:3')}</Grid></Stack></Section>
    if (variant.mode === 'offset') return <Section {...hero} surface="page" {...sectionProps}><Grid columns={{ xs: 1, md: 3 }} gap={24} alignItems="center"><GridItem span={{ xs: 1, md: 2 }}>{image(variant.image, '16:9')}</GridItem><GridItem>{intro}</GridItem></Grid></Section>
    return <Section {...hero} surface="panel" {...sectionProps}><Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">{intro}<Stack gap={24}>{image(variant.image, '16:9')}<Card><Paragraph size="lg" weight="semibold">{supporting}</Paragraph></Card></Stack></Grid></Section>
  }
  if (variant.mode === 'grid') return <Section {...hero} surface={variant.surface} {...sectionProps}><Stack gap={40}>{intro}{features}</Stack></Section>
  if (variant.mode === 'stack') return <Section {...hero} surface={variant.surface} {...sectionProps}><Stack gap={32}><Intro {...{ title, description, eyebrow, children, actions, contentAlign }} />{features}</Stack></Section>
  if (variant.mode === 'aside') return <Section {...hero} surface={variant.surface} {...sectionProps}><Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">{intro}<Stack gap={16}>{panel}{panel}</Stack></Grid></Section>
  if (variant.mode === 'cards') return <Section {...hero} surface={variant.surface} {...sectionProps}><Stack gap={32}><Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">{intro}{panel}</Grid>{features}</Stack></Section>
  return <Section {...hero} surface={variant.surface} {...sectionProps}><Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center"><Stack gap={16}>{image(yosemite, '16:9')}{panel}</Stack>{intro}</Grid></Section>
}
