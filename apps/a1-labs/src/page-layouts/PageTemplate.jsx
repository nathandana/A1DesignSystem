import React from 'react'
import { Blockquote, Card, Figure, Grid, GridItem, Heading, Link, PageLayout, Paragraph, Section, Stack, TopHeader } from '@gtivr4/a1-design-system-react'
import valleyPhoto from '../../../../examples/portfolio/img/YosemiteTunnel.jpg'
import forestPhoto from '../../../../examples/portfolio/img/Redwood-Twins.jpg'

export const pageLayoutDefaults = { layout: 'single', gap: 'lg', contentWidth: 'lg', proportions: null, columnContent: ['article', 'cards', 'cards'] }

export const PAGE_LAYOUTS = [
  { value: 'single', label: 'Single column', count: 1, description: 'One centered content column, with a header and footer.' },
  { value: 'two', label: 'Two columns', count: 2, defaultProportions: '1-1', description: 'Two adjustable columns from the medium breakpoint. One column on smaller screens.' },
  { value: 'three', label: 'Three columns', count: 3, defaultProportions: '1-1-1', description: 'Three adjustable columns on large screens, two equal columns on medium screens and one on small screens.' },
  { value: 'left', label: 'Left sidebar', count: 2, defaultProportions: '1-2', aside: 0, description: 'A supporting column before the main content, starting at one-third of the grid. Columns stack in that order on small screens.' },
  { value: 'right', label: 'Right sidebar', count: 2, defaultProportions: '2-1', aside: 1, description: 'A supporting column after the main content, starting at one-third of the grid. Columns stack in that order on small screens.' },
]

// Small integer spans keep the grid and the displayed fractions in agreement.
const COLUMN_WEIGHTS = {
  2: [[1, 1], [2, 1], [1, 2], [3, 1], [1, 3]],
  3: [[1, 1, 1], [2, 1, 1], [1, 2, 1], [1, 1, 2], [4, 1, 1], [1, 4, 1], [1, 1, 4]],
}

function greatestCommonDivisor(a, b) {
  return b === 0 ? a : greatestCommonDivisor(b, a % b)
}

export function columnProportions(count) {
  return (COLUMN_WEIGHTS[count] ?? []).map(weights => {
    const total = weights.reduce((sum, weight) => sum + weight, 0)
    const label = weights.map(weight => {
      const divisor = greatestCommonDivisor(weight, total)
      return `${weight / divisor}/${total / divisor}`
    }).join(' | ')
    return { value: weights.join('-'), label, weights, total }
  })
}

export function templateGrid(selected, proportions) {
  if (selected.count === 1) return { columns: { xs: 1 }, spans: [{ xs: 1 }] }
  const options = columnProportions(selected.count)
  const choice = options.find(item => item.value === proportions)
    ?? options.find(item => item.value === selected.defaultProportions)
  return selected.count === 3
    ? { columns: { xs: 1, md: 2, lg: choice.total }, spans: choice.weights.map(weight => ({ xs: 1, md: 1, lg: weight })) }
    : { columns: { xs: 1, md: choice.total }, spans: choice.weights.map(weight => ({ xs: 1, md: weight })) }
}

export function ExampleArticle({ titleId }) {
  return <Stack as="article" gap="lg" aria-labelledby={titleId}>
    <Stack gap="sm">
      <Heading as="h2" id={titleId} tabIndex={-1} size="lg">A slower way to see the outdoors</Heading>
      <Paragraph>We arrived with a list of places to photograph. By the end of the morning, the list was folded into a pocket and we were watching the shadows move across the valley.</Paragraph>
    </Stack>
    <Figure src={valleyPhoto} alt="Black-and-white view of Yosemite Valley, with granite cliffs above a forest and a waterfall on the right."
      caption="The wide view: granite walls, forest and a bright ribbon of falling water." aspectRatio="16:9" radius="sm" />
    <Heading as="h3" size="md">Leave space in the plan</Heading>
    <Paragraph>Our first stop was supposed to be brief. A few photographs, a sip of coffee, then back on the road. Instead, we stayed. The scene changed each time a cloud passed overhead, bringing a different ridge into focus and softening the trees below.</Paragraph>
    <Paragraph>Without the pressure to move on, small details began to matter: the curve of a branch in the foreground, the sound of someone closing a notebook, the way the waterfall almost disappeared against the pale rock. None of those things had made it onto our itinerary.</Paragraph>
    <Blockquote variant="border" cite="From the field notebook">The best part of the day was the hour we had not planned.</Blockquote>
    <Heading as="h3" size="md">Trade the wide view for a closer look</Heading>
    <Paragraph>Later, among the trees, the scale of the landscape changed. We stopped looking for a single sweeping composition and started noticing patterns: furrows in the bark, overlapping branches and thin threads of light between the trunks.</Paragraph>
    <Figure src={forestPhoto} alt="Black-and-white close view of two redwood trunks surrounded by delicate branches."
      caption="A closer look reveals the texture and rhythm of the forest." aspectRatio="4:3" radius="sm" />
    <Paragraph>One photograph held the whole valley. Another held only a small piece of bark. Placed beside each other, they told a fuller story than either image could on its own. The quiet details gave the larger scene somewhere to land.</Paragraph>
    <Heading as="h3" size="md">Bring a little of that attention home</Heading>
    <Paragraph>That evening, we wrote down three things we wanted to remember before looking through the photographs. The notes were ordinary: a patch of afternoon light, a shared sandwich, a long stretch without checking the time. They were also the details that made the day feel like ours.</Paragraph>
    <Paragraph>On the next walk, we left the checklist at home. A familiar route was enough. There was still plenty to notice.</Paragraph>
  </Stack>
}

export function ExampleCards({ titleId }) {
  return <Stack gap="lg" aria-labelledby={titleId}>
    <Heading as="h2" id={titleId} tabIndex={-1} size="lg">More ways to explore</Heading>
    <Card as="article">
      <Stack gap="md">
        <Figure src={valleyPhoto} alt="Granite cliffs and forest in Yosemite Valley." aspectRatio="16:9" radius="sm" />
        <Heading as="h3" size="md">Make room for a slower morning</Heading>
        <Paragraph>Choose one place to spend time, take a notebook and let the light set the pace. A short visit can become the part of the day you remember.</Paragraph>
      </Stack>
    </Card>
    <Card as="article">
      <Stack gap="md">
        <Figure src={forestPhoto} alt="Textured redwood trunks beneath a canopy of branches." aspectRatio="16:9" radius="sm" />
        <Heading as="h3" size="md">Look closer at the forest</Heading>
        <Paragraph>Follow the lines of a trunk or the shape of a leaf. Small compositions offer a different way to describe a familiar landscape.</Paragraph>
      </Stack>
    </Card>
    <Card as="article" icon="edit_note">
      <Stack gap="md">
        <Heading as="h3" size="md">Keep a small field notebook</Heading>
        <Paragraph>Write down a sound, a color and a moment before you review your photographs. These small observations can bring a day back into focus.</Paragraph>
      </Stack>
    </Card>
  </Stack>
}

export function PageTemplate({ layout = pageLayoutDefaults.layout, gap = pageLayoutDefaults.gap, contentWidth = pageLayoutDefaults.contentWidth, proportions = pageLayoutDefaults.proportions, columnContent = pageLayoutDefaults.columnContent }) {
  const selected = PAGE_LAYOUTS.find(item => item.value === layout) ?? PAGE_LAYOUTS[0]
  const width = contentWidth === 'full' ? undefined : contentWidth
  const grid = templateGrid(selected, proportions)
  return <PageLayout
    header={<TopHeader role="presentation" logo={<Heading as="span" size="sm">Field notes</Heading>} logoHref="#page-title"
      navItems={Array.from({ length: selected.count }, (_, index) => ({ id: `column-${index + 1}`, label: `Column ${index + 1}`, href: `#column-${index + 1}` }))} />}
    footer={<Section as="div" padding="sm" contentWidth={width} surface="panel" borderSize="xs" borderSides={['top']}>
      <Stack direction={{ xs: 'column', md: 'row' }} justify="between" gap="sm">
        <Paragraph size="sm" color="muted">© 2026 Field notes</Paragraph>
        <Link href="#page-title" size="sm">Back to top</Link>
      </Stack>
    </Section>}
  >
    <Section as="div" padding={{ xs: 'sm', md: 'md' }} contentWidth={width} gap={gap || undefined} data-page-template-section>
      <Heading as="h1" id="page-title" tabIndex={-1} size="xl">Small journeys, lasting impressions</Heading>
      <Paragraph color="muted">Stories and ideas for finding something new in the places around us.</Paragraph>
      <Grid columns={grid.columns} gap="lg" alignItems="start">
        {Array.from({ length: selected.count }, (_, index) => {
          const titleId = `column-${index + 1}`
          const Content = columnContent[index] === 'cards' ? ExampleCards : ExampleArticle
          return <GridItem key={titleId} span={grid.spans[index]}>
            <Section as={selected.aside === index ? 'aside' : 'div'} padding="none" aria-labelledby={titleId} data-template-column={index + 1}>
              <Content titleId={titleId} />
            </Section>
          </GridItem>
        })}
      </Grid>
    </Section>
  </PageLayout>
}

export { valleyPhoto, forestPhoto }
