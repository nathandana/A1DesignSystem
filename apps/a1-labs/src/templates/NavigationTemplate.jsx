import React, { useEffect, useRef, useState } from 'react'
import { Button, Code, Heading, IconButton, Inset, NavigationTree, PageLayout, PageTitle, Paragraph, Section, Stack, TopHeader } from '@gtivr4/a1-design-system-react'
import { resolveLabel } from '../../../a1-web/src/labels/systemLabels.js'
import labels from '../../../../system/labels/navigation-template.json'
import breakpoints from '../../../../system/tokens/breakpoint.json'
import { documentation, navigationItem } from './navigationTemplateData.js'
import '../documentation-navigation/documentation-navigation.css'
import './templates.css'

const t = key => resolveLabel(labels, 'en', `navigationTemplate.${key}`)

export function NavigationTemplate({ demoState, navigationMode = 'title' }) {
  const selected = demoState.navigationSelection
  const item = navigationItem(documentation.items, selected) ?? documentation.items[0]
  const page = documentation.pages[item.id]
  const [open, setOpen] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const root = useRef(null)
  useEffect(() => {
    const view = root.current.ownerDocument.defaultView
    const query = view.matchMedia(`(max-width: ${breakpoints.breakpoint.md.max.$value})`)
    const update = event => setOverlay(event.matches)
    setOverlay(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])
  useEffect(() => { setOpen(false) }, [navigationMode])
  const closeNavigation = (restoreFocus = true) => {
    setOpen(false)
    if (open && overlay && restoreFocus) {
      const doc = root.current?.ownerDocument
      doc?.defaultView.requestAnimationFrame(() => doc.getElementById('template-navigation-open')?.focus())
    }
  }
  const openNavigation = () => {
    setOpen(true)
    const doc = root.current.ownerDocument
    doc.defaultView.requestAnimationFrame(() => doc.querySelector('#template-navigation input, #template-navigation [role="tree"] [tabindex="0"]')?.focus())
  }
  const buttonProps = { id: 'template-navigation-open', 'aria-expanded': open, 'aria-controls': 'template-navigation', onClick: openNavigation }
  const labelledTrigger = <Button {...buttonProps} variant="secondary" icon="account_tree">{t('open')}</Button>
  return <div className={`a1-template a1-template--documentation a1-documentation-trigger--${navigationMode}`} ref={root}>
    <PageLayout stickyHeader header={<TopHeader role="presentation" logoText={documentation.brand} endContent={overlay && navigationMode === 'header' ? <IconButton {...buttonProps} icon="account_tree" label={t('open')} variant="secondary" /> : undefined} />} footer={<Inset space={16}><Paragraph size="sm" color="muted">{documentation.brand} · {t('sample')}</Paragraph></Inset>} sidebar={
      <NavigationTree id="template-navigation" aria-label={t('navigation')} searchLabel={t('search')}
        inert={overlay && !open ? true : undefined} items={documentation.items} defaultExpandedIds={documentation.items.filter(entry => entry.children?.length).map(entry => entry.id)} selectedId={item.id} searchable sortable
        open={open} onClose={() => closeNavigation()} onSelect={id => {
          demoState.setNavigationSelection(id)
          closeNavigation()
        }} />
    }>
      <PageTitle className={overlay && navigationMode === 'title-icon' ? 'a1-documentation-title-trigger' : undefined} title={item.label} description={page.description} contentWidth="lg"
        meta={{ label: t('documentation'), status: 'info', icon: null }}
        actions={overlay && navigationMode === 'title' ? labelledTrigger : undefined}>
        {overlay && navigationMode === 'title-icon' && <IconButton {...buttonProps} icon="account_tree" label={t('open')} variant="secondary" />}
      </PageTitle>
      {overlay && navigationMode === 'floating-icon' && <div className="a1-documentation-trigger-floating-icon"><Button {...buttonProps} className="a1-documentation-trigger-round" variant="primary" size="lg" icon="account_tree" aria-label={t('open')} /></div>}
      {overlay && navigationMode === 'floating' && <div className="a1-documentation-trigger-floating"><Button {...buttonProps} variant="primary" icon="account_tree">{t('open')}</Button></div>}
      {overlay && navigationMode === 'bottom' && <div className="a1-documentation-trigger-bottom">{labelledTrigger}</div>}
      {overlay && navigationMode === 'edge' && <div className="a1-documentation-trigger-edge"><IconButton {...buttonProps} icon="account_tree" label={t('open')} variant="secondary" size="lg" /></div>}
      {page.sections.map(part => <Section key={part.title} padding={{ xs: 'xs', md: 'sm', lg: 'md' }} contentWidth="lg"><Stack gap={16}>
        <Heading as="h2" size="lg">{part.title}</Heading>
        {part.paragraphs.map(text => <Paragraph key={text}>{text}</Paragraph>)}
        {part.code && <Code variant="block" wrapping copyCode>{part.code}</Code>}
      </Stack></Section>)}
    </PageLayout>
  </div>
}
