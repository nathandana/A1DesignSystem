import React from 'react'
import { Grid, Section, Stack } from '@gtivr4/a1-design-system-react'
import './banner-page-preview.css'

function Lines({ short = false }) {
  return <Stack gap={12}>
    <div className="a1-banner-wireframe__line a1-banner-wireframe__line--heading" />
    <div className="a1-banner-wireframe__line" />
    <div className="a1-banner-wireframe__line a1-banner-wireframe__line--short" />
    {!short && <div className="a1-banner-wireframe__line a1-banner-wireframe__line--medium" />}
  </Stack>
}

// Decorative context only: the shapes do not imply working navigation or content.
export function BannerPagePreview({ children, label }) {
  return <div className="a1-banner-wireframe">
    <header className="a1-banner-wireframe__header" aria-hidden="true">
      <div className="a1-banner-wireframe__logo" />
      <div className="a1-banner-wireframe__navigation"><span /><span /><span /></div>
      <div className="a1-banner-wireframe__action" />
    </header>
    <main aria-label={label}>
      {children}
      <div aria-hidden="true" className="a1-banner-wireframe__body">
        <Section padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl">
          <Stack gap={32}>
            <Lines short />
            <Grid columns={{ xs: 1, md: 3 }} gap={24}>
              {[1, 2, 3].map(item => <div className="a1-banner-wireframe__card" key={item}>
                <div className="a1-banner-wireframe__image" /><Lines short />
              </div>)}
            </Grid>
          </Stack>
        </Section>
        <Section padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl" surface="panel">
          <Grid columns={{ xs: 1, md: 2 }} gap={32} alignItems="center">
            <div className="a1-banner-wireframe__image a1-banner-wireframe__image--large" />
            <Lines />
          </Grid>
        </Section>
      </div>
    </main>
    <footer aria-hidden="true" className="a1-banner-wireframe__footer">
      <Section padding={{ xs: 'md', lg: 'lg' }} contentWidth="xl">
        <Grid columns={{ xs: 2, md: 4 }} gap={32}>
          {[1, 2, 3, 4].map(item => <Lines short key={item} />)}
        </Grid>
      </Section>
    </footer>
  </div>
}
