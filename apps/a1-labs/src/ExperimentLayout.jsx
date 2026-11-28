import React, { useEffect, useState } from 'react'
import {
  BottomSheet, Heading, IconButton, Inset, PageLayout, Paragraph,
  SearchField, Section, SideNav, Stack, TreeMenu,
} from '@gtivr4/a1-design-system-react'
import breakpoints from '../../../system/tokens/breakpoint.json'
import { categoryHref, categoryTreeId, listedEntries, experimentCategories, experimentTree, experimentDisplayTitle, templateTree } from './experiments.js'
import { useLabsSearch } from './useSearchShortcut.js'
import { LabsHeader } from './LabsHeader.jsx'

// Same responsive contract as a1-web: configuration moves to a BottomSheet
// at sm and below; SideNav owns its desktop/overlay breakpoint internally.
const sidebarOverlayQuery = `(max-width: ${breakpoints.breakpoint.md.max.$value})`
const mobileQuery = `(max-width: ${breakpoints.breakpoint.sm.max.$value})`

export function ExperimentLayout({ experiment, onOpenSettings, configuration, children, headingVisible = false, edgeToEdge = false, contentClassName, configurationDetent, onConfigurationDetentChange }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const { handleShortcut } = useLabsSearch()
  const [search, setSearch] = useState('')
  const isTemplate = experiment.category === 'templates'
  const initialGroup = isTemplate ? `template-group-${experiment.templateGroup}` : categoryTreeId(experiment.category)
  const [expandedIds, setExpandedIds] = useState([initialGroup])
  const [isSidebarOverlay, setIsSidebarOverlay] = useState(() => window.matchMedia(sidebarOverlayQuery).matches)
  const [isSmDown, setIsSmDown] = useState(() => window.matchMedia(mobileQuery).matches)

  useEffect(() => {
    document.title = `${experimentDisplayTitle(experiment)} · A1 Labs`
    const query = window.matchMedia(mobileQuery)
    const update = event => setIsSmDown(event.matches)
    const sidebarQuery = window.matchMedia(sidebarOverlayQuery)
    const updateSidebar = event => setIsSidebarOverlay(event.matches)
    setIsSmDown(query.matches)
    setIsSidebarOverlay(sidebarQuery.matches)
    query.addEventListener('change', update)
    sidebarQuery.addEventListener('change', updateSidebar)
    return () => {
      query.removeEventListener('change', update)
      sidebarQuery.removeEventListener('change', updateSidebar)
    }
  }, [experiment.title])

  const query = search.trim().toLocaleLowerCase()
  const categories = isTemplate ? templateTree(search) : experimentTree(search)

  function selectTreeItem(id, event) {
    if (isTemplate && id.startsWith('template-group-')) {
      if (event?.type === 'keydown') { const group = templateTree().find(item => item.id === id); if (group) window.location.assign(group.href); return }
      setExpandedIds(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id]); return
    }
    if (experimentCategories.some(category => categoryTreeId(category.id) === id)) {
      if (event?.type === 'keydown') { const category = experimentCategories.find(item => categoryTreeId(item.id) === id); if (category) window.location.assign(categoryHref(category.id)); return }
      setExpandedIds(previous => previous.includes(id) ? previous.filter(value => value !== id) : [...previous, id])
      return
    }
    setSidebarOpen(false)
    // TreeMenu handles Enter/Space itself; its onSelect owns keyboard navigation.
    if (event?.type === 'keydown') {
      const href = listedEntries.find(item => item.id === id)?.href
      if (href) window.location.assign(href)
    }
  }

  return (
    <PageLayout
      className="a1-labs-experiment-layout"
      onKeyDown={handleShortcut}
      stickyHeader
      viewportHeight
      header={
        <LabsHeader onOpenSettings={onOpenSettings} />
      }
      sidebar={
        <SideNav
          aria-label="Labs navigation"
          collapseButtonPlacement="none"
          header={
            <SearchField
              aria-label={isTemplate ? "Filter templates" : "Filter navigation"}
              autoComplete="off"
              size="compact"
              value={search}
              onChange={event => {
                const value = event.target.value
                setSearch(value)
                setExpandedIds(value.trim()
                  ? (isTemplate ? templateTree(value) : experimentTree(value)).map(category => category.id)
                  : [initialGroup])
              }}
            />
          }
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
        >
          <TreeMenu
            aria-label={isTemplate ? "Template navigation tree" : "Labs navigation tree"}
            items={categories}
            selectedId={experiment.id}
            expandedIds={expandedIds}
            onExpandedChange={setExpandedIds}
            showExpandControls
            variant="expanded"
            onSelect={selectTreeItem}
          />
          {query && categories.length === 0 && (
            <Inset space={16}>
              <Paragraph size="sm" color="muted" role="status">No results found.</Paragraph>
            </Inset>
          )}
        </SideNav>
      }
      aside={isSmDown || !configuration ? undefined : (
        <div className="a1-labs-configuration">{configuration}</div>
      )}
    >
      <Section className={contentClassName} padding={edgeToEdge ? 'none' : { xs: 'sm', md: 'md' }} gap={!edgeToEdge && isSidebarOverlay ? 'lg' : undefined}>
        {isSidebarOverlay ? <Stack direction="row" align="center" gap={12}>
          <IconButton
            icon="view_sidebar"
            label="Open navigation"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen(true)}
          />
          <Heading as="h1" size="lg">{experimentDisplayTitle(experiment)}</Heading>
        </Stack> : <Heading as="h1" className={headingVisible ? undefined : "a1-sr-only"}>{experimentDisplayTitle(experiment)}</Heading>}
        {children}
      </Section>
      {isSmDown && configuration && !sidebarOpen && (
        <BottomSheet title="Configure" detents={[0.55, 0.95]} defaultDetent={0} detent={configurationDetent} onDetentChange={onConfigurationDetentChange}>
          {configuration}
        </BottomSheet>
      )}
    </PageLayout>
  )
}
