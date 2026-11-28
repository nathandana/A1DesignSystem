import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Button, Card, Figure, Grid, Heading, PageLayout, Paragraph, Section, SelectField, Stack } from '@gtivr4/a1-design-system-react'
import { GlobalSearchDialog } from '../../a1-web/src/search/GlobalSearchDialog.jsx'
import { AboutPage } from './AboutPage.jsx'
import { ReleaseNotesPage } from './ReleaseNotesPage.jsx'
import { ExperimentPage } from './ExperimentPage.jsx'
import { ExperimentLayout } from './ExperimentLayout.jsx'
import { templateGroups, templateGroupHref } from './template-categories/template-groups.js'
import { LabsHeader } from './LabsHeader.jsx'
import { allExperiments, categoryHref, categoryTreeId, experimentCategories, experimentRedirects, experiments, templates } from './experiments.js'
import { AppearanceContext, AppearanceSettings, useAppearanceSettings } from './AppearanceSettings.jsx'
import { LabsSearchContext, useLabsSearch, useSearchShortcut } from './useSearchShortcut.js'
import { labsSearchEntries } from './labs-search.js'
import { categoryLabel, experimentSorts, filterExperiments, readExperimentFilters, typeLabel } from './experiment-filters.js'

export function App() {
  const settings = useAppearanceSettings()
  const [searchOpen, setSearchOpen] = useState(false)
  const openSearch = useCallback(() => setSearchOpen(true), [])
  const handleShortcut = useSearchShortcut(openSearch, !settings.open && !searchOpen)
  const search = useMemo(() => ({ openSearch, handleShortcut }), [openSearch, handleShortcut])
  const searchEntries = useMemo(() => labsSearchEntries.map(entry => ({
    ...entry,
    onSelect: () => window.location.assign(entry.href),
  })), [])
  let path = window.location.pathname.replace(/\/$/, '')
  if (path === '/about' && window.location.hash === '#release-notes') {
    window.history.replaceState(null, '', `/release-notes${window.location.search}`)
    path = '/release-notes'
  }
  if (experimentRedirects[path]) {
    window.history.replaceState(null, '', experimentRedirects[path])
    path = window.location.pathname
  }
  // Hidden experiments aren't listed, but their addresses still open them.
  const experiment = allExperiments.find(item => item.href === path)
  const category = experimentCategories.find(item => categoryHref(item.id) === path)
  const templateGroup = templateGroups.find(item => templateGroupHref(item.key) === path)
  return (
    <AppearanceContext.Provider value={settings}>
      <LabsSearchContext.Provider value={search}>
        {path === '/release-notes' ? <ReleaseNotesPage onOpenSettings={settings.openSettings} /> : path === '/about' ? <AboutPage onOpenSettings={settings.openSettings} /> : experiment
          ? <ExperimentPage experiment={experiment} onOpenSettings={settings.openSettings} appearance={settings} />
          : templateGroup ? <ExperimentGallery onOpenSettings={settings.openSettings} isTemplates templateGroup={templateGroup} /> : category ? <CategoryPage category={category} onOpenSettings={settings.openSettings} /> : <ExperimentGallery onOpenSettings={settings.openSettings} isTemplates={path === "/templates"} />}
        <AppearanceSettings settings={settings} />
        <GlobalSearchDialog
          open={searchOpen}
          entries={searchEntries}
          onClose={() => setSearchOpen(false)}
          label="Search Labs"
          emptyDescription="Try an experiment name, a category such as forms or motion, or a related term."
        />
      </LabsSearchContext.Provider>
    </AppearanceContext.Provider>
  )
}

function ExperimentGallery({ onOpenSettings, isTemplates = false, category, templateGroup }) {
  const { handleShortcut } = useLabsSearch()
  // Sitewide search (header button or "/") replaces the old gallery filter.
  const [sort, setSort] = useState(() => readExperimentFilters(window.location.search).sort)
  const entries = templateGroup ? templates.filter(item => item.templateGroup === templateGroup.key) : category ? (isTemplates ? templates : experiments).filter(item => item.category === category.id) : isTemplates ? templates : experiments
  const title = templateGroup?.title ?? category?.label ?? (isTemplates ? 'All templates' : 'All experiments')
  const sorted = filterExperiments(entries, { sort })

  useEffect(() => { document.title = templateGroup ? `${templateGroup.title} templates · A1 Labs` : isTemplates ? 'Templates · A1 Labs' : 'A1 Labs' }, [isTemplates, templateGroup])
  useEffect(() => {
    const url = new URL(window.location.href)
    for (const retired of ['category', 'type', 'q']) url.searchParams.delete(retired)
    url.searchParams.set('sort', sort)
    window.history.replaceState(null, '', url)
  }, [sort])
  useEffect(() => {
    const restore = () => setSort(readExperimentFilters(window.location.search).sort)
    window.addEventListener('popstate', restore)
    return () => window.removeEventListener('popstate', restore)
  }, [])

  const renderCards = (items, label, grouped = false) => <Grid columns={{ xs: 1, sm: 2, md: 2, lg: 3, xl: 4 }} gap={24} role="group" aria-label={label}>
          {items.map(experiment => (
            <Card
              key={experiment.id}
              variant="navigation"
              href={experiment.href}
              data-experiment={experiment.id}
              aria-labelledby={experiment.id}
            >
              <Stack gap={12}>
                <Figure src={experiment.preview} alt={experiment.previewAlt} aspectRatio="16:9" radius="sm" />
                <Stack gap={8}>
                  <Paragraph size="xs" color="muted">{isTemplates ? templateGroups.find(group => group.key === experiment.templateGroup)?.title : `${String(entries.indexOf(experiment) + 1).padStart(3, '0')} · ${categoryLabel(experiment.category)}`}</Paragraph>
                  <Heading as={grouped ? "h3" : "h2"} size="sm" id={experiment.id}>{experiment.title}</Heading>
                  <Paragraph size="sm" color="muted">{experiment.description}</Paragraph>
                  <Paragraph size="xs" color="muted"><span className="a1-sr-only">Types: </span>{experiment.types.map(typeLabel).join(' · ')}</Paragraph>
                </Stack>
              </Stack>
            </Card>
          ))}
        </Grid>

  // The document is the only scroll region; the header stays pinned above it.
  return (
    <PageLayout stickyHeader onKeyDown={handleShortcut} header={<LabsHeader onOpenSettings={onOpenSettings} current={isTemplates ? "templates" : "home"} />}>
      <Section padding={{ xs: 'sm', md: 'md' }} gap="lg">
        <Stack gap={12}>
          <Heading as="h1" size="lg">{title}</Heading>
          {isTemplates && <nav aria-label="Template categories"><Stack direction="row" wrap gap={8}><Button as="a" href="/templates" variant="secondary" size="sm">All templates</Button>{templateGroups.map(group => <Button key={group.key} as="a" href={templateGroupHref(group.key)} variant="secondary" size="sm">{group.title}</Button>)}</Stack></nav>}
          {!isTemplates && <nav aria-label="Experiment categories"><Stack direction="row" wrap gap={8}>{experimentCategories.filter(category => category.id !== 'templates').map(category => <Button key={category.id} as="a" href={categoryHref(category.id)} variant="secondary" size="sm">{category.label}</Button>)}</Stack></nav>}
          <Stack direction="row" align="center" justify="between" wrap gap={16}>
            <Paragraph size="sm" color="muted">{entries.length} {isTemplates ? (entries.length === 1 ? 'template' : 'templates') : 'experiments'}</Paragraph>
            <SelectField aria-label={isTemplates ? 'Sort templates' : 'Sort experiments'} size="compact" value={sort} onChange={event => setSort(event.target.value)}>
              {experimentSorts.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </SelectField>
          </Stack>
        </Stack>
        {isTemplates && !templateGroup ? <Stack gap="xl">{templateGroups.map(group => {
          const items = sorted.filter(item => item.templateGroup === group.key)
          return items.length ? <Section key={group.key} padding="none" gap="md" aria-labelledby={`template-group-heading-${group.key}`}><Heading as="h2" size="md" id={`template-group-heading-${group.key}`}>{group.title}</Heading>{renderCards(items, group.title, true)}</Section> : null
        })}</Stack> : renderCards(sorted, isTemplates ? 'Templates' : 'Experiments')}

      </Section>
    </PageLayout>
  )
}

function CategoryPage({ category, onOpenSettings }) {
  const items = filterExperiments((category.id === 'templates' ? templates : experiments).filter(item => item.category === category.id), { sort: 'az' })
  const parent = { id: categoryTreeId(category.id), category: category.id, title: category.label }
  return <ExperimentLayout experiment={parent} headingVisible onOpenSettings={onOpenSettings}><Stack gap={24}><Paragraph size="sm" color="muted">{items.length} {category.id === 'templates' ? 'templates' : 'experiments'}</Paragraph><Grid columns={{ xs: 1, sm: 2, md: 2, lg: 3, xl: 4 }} gap={24} role="group" aria-label={category.label}>{items.map(item => <Card key={item.id} variant="navigation" href={item.href} data-experiment={item.id}><Stack gap={12}><Figure src={item.preview} alt={item.previewAlt} aspectRatio="16:9" radius="sm" /><Stack gap={8}><Heading as="h2" size="sm">{item.title}</Heading><Paragraph size="sm" color="muted">{item.description}</Paragraph></Stack></Stack></Card>)}</Grid></Stack></ExperimentLayout>
}
