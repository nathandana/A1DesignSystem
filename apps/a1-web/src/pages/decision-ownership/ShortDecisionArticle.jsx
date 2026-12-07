import { useState } from 'react'
import { BackgroundBanner, Breadcrumb, Card, Divider, Grid, Heading, Paragraph, Section, Slider, Stack } from '@gtivr4/a1-design-system-react'
import { anchors, categories, distribution, roundDistribution } from './model.js'
import './decision-ownership.css'

const maturityStages = ['Instructions only', 'Shared components', 'Guided pattern selection', 'Mature, integrated system']
const familiarityStages = ['Brand-new project', 'New product in a known ecosystem', 'Established application', 'Established website']
const ownerLabels = {
  architecture: 'Built into the system',
  governance: 'Guided by rules and skills',
  agent: 'Left to the designer or agent',
  business: 'Left to the user or business',
}

function StageSlider({ label, stages, value, onChange }) {
  return (
    <Stack gap="xs">
      <Slider label={label} variant="subtle" min={0} max={stages.length - 1}
        value={value} onChange={onChange} formatValue={index => stages[index]} showValue={false} />
      <Paragraph size="sm" color="muted">{stages[value]}</Paragraph>
    </Stack>
  )
}

export function ShortDecisionArticle({ post }) {
  const [maturity, setMaturity] = useState(2)
  const [familiarity, setFamiliarity] = useState(3)
  const shares = roundDistribution(distribution(anchors[maturity], anchors[familiarity]))

  return (
    <article>
      <BackgroundBanner
        as="header"
        title={post.title}
        description={post.description}
        imageSrc="/blog/decision-hierarchy-paper.webp"
        sectionProps={{ contentWidth: 'sm' }}
      />
      <Section padding="lg" contentWidth="sm">
        <Stack gap="lg">
          <Breadcrumb items={[{ label: 'Blog', href: '/blog' }, { label: 'Decision ownership' }]} />
          <Stack gap="md">
            <Paragraph>A decision can be settled in a design review and still be open on every project. Someone has to remember what the team agreed, find the guidance and turn it into a working interface. Two teams can follow the same guidance in good faith and produce different results. An AI agent can repeat that work every time it generates a screen.</Paragraph>
            <Heading as="h2" size="md">How decisions become part of the system</Heading>
            <Paragraph>As a system matures, teams give recurring decisions a home. Shared styles carry choices about type and spacing. Components carry behavior, including how a control responds to a keyboard. Patterns bring those pieces together around familiar tasks. Choosing a pattern can settle dozens of smaller questions at once.</Paragraph>
            <Paragraph>For the person using a product, the payoff is predictability. What they learn in one part of the product helps them use another. For the teams building it, the payoff continues as the product changes. A team that improves keyboard behavior in a shared component can deliver that improvement to every product that adopts the update.</Paragraph>
            <Heading as="h2" size="md">What still needs judgment</Heading>
            <Paragraph>With fewer routine choices to revisit, a team can spend more of a design review on the task itself. What is the person trying to accomplish? Which information will help them choose? Which steps could disappear altogether? Those decisions carry more weight because their answers can change what the product asks of someone.</Paragraph>
            <Paragraph>The same distinction matters for AI agents. An agent working on a familiar product can reuse more of what the team already knows. On a new product, it can draw on the same components while helping the team explore several ways to meet a new need. In both cases, people still set the goal and judge whether the result serves it.</Paragraph>
          </Stack>
          <Card as="section" aria-labelledby="decision-example-title">
            <Stack gap="lg">
              <Stack gap="xs">
                <Heading id="decision-example-title" as="h2" size="md">Who decides?</Heading>
                <Paragraph>Move each slider to explore how system maturity and familiarity with a project can change who makes the decisions. The percentages illustrate the idea.</Paragraph>
              </Stack>
              <Grid columns={{ xs: 1, md: 2 }} gap="md">
                <StageSlider label="Design system maturity" stages={maturityStages} value={maturity} onChange={setMaturity} />
                <StageSlider label="Project familiarity" stages={familiarityStages} value={familiarity} onChange={setFamiliarity} />
              </Grid>
              <Divider space="none" />
              <Stack as="figure" className="a1-decision-distribution" gap="md">
                <Paragraph as="figcaption" size="sm" color="muted">Illustrative share of decisions</Paragraph>
                {categories.map(({ key }, index) => (
                  <Stack key={key} gap="xs">
                    <Stack direction="row" justify="between" align="baseline" gap="sm">
                      <Paragraph size="sm">{ownerLabels[key]}</Paragraph>
                      <Paragraph size="sm"><strong>{shares[index]}%</strong></Paragraph>
                    </Stack>
                    <div className="a1-decision-share-track" aria-hidden="true">
                      <span style={{ inlineSize: `${shares[index]}%` }} />
                    </div>
                  </Stack>
                ))}
              </Stack>
            </Stack>
          </Card>
          <Stack gap="md">
            <Heading as="h2" size="md">A practical measure of maturity</Heading>
            <Paragraph>Look at the questions that came up on the last few projects. If several teams debated the same issue and reached the same answer, that answer may belong in the system. If the answer changed because the people or the task were different, the team has found a choice worth leaving open.</Paragraph>
            <Paragraph>Over time, that practice changes what a team spends its attention on. Each project starts with more of the organization’s experience already built in. The decisions that remain are the ones where understanding this particular product and the people who use it can make a difference.</Paragraph>
          </Stack>
        </Stack>
      </Section>
    </article>
  )
}
