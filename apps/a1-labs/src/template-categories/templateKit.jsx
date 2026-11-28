import React, { useState, useEffect, useRef, useMemo } from 'react'
import { TreeMenu } from '@gtivr4/a1-design-system-react'
export { TreeMenu }
import { Accordion, AreaChart, Banner, BarChart, Blockquote, Button, ButtonContainer, Card, CheckboxGroup, ChoiceGroup, Code, DataTable, DateField, DefinitionList, Dialog, Divider, Figure, Grid, GridItem, Heading, Icon, Link, LineChart, MessageBadge, MessageEmptyState, PageLayout, PageNav, Paragraph, SearchField, Section, SectionSeparator, Stack, Stat, StatusBar, Switch, Tabs, TabList, Tab, TabPanel, TextField, TextareaField, SelectField, TopHeader, Calendar, SideNav, SideNavItem, BottomSheet, IconButton, Inset, StepTracker, StickyActions, Toolbar, ToolbarGroup } from '@gtivr4/a1-design-system-react'
import valleyPhoto from '../../../../examples/portfolio/img/YosemiteTunnel.jpg'
import forestPhoto from '../../../../examples/portfolio/img/Redwood-Twins.jpg'
import './templates.css'

export { React, useState, useEffect, useRef, useMemo, Accordion, AreaChart, Banner, BarChart, Blockquote, Button, ButtonContainer, Card, CheckboxGroup, ChoiceGroup, Code, DataTable, DateField, DefinitionList, Dialog, Divider, Figure, Grid, GridItem, Heading, Icon, Link, LineChart, MessageBadge, MessageEmptyState, PageLayout, PageNav, Paragraph, SearchField, Section, SectionSeparator, Stack, Stat, StatusBar, Switch, Tabs, TabList, Tab, TabPanel, TextField, TextareaField, SelectField, TopHeader, Calendar, SideNav, SideNavItem, BottomSheet, IconButton, Inset, StepTracker, StickyActions, Toolbar, ToolbarGroup, valleyPhoto, forestPhoto }

export function Shell({ children, brand = 'Northstar', minimal = false, workspace = false, showFooter = !workspace, footerContentWidth = 'xl', footerPadding = 'sm', sidebar, aside, viewportHeight = workspace, stickyHeader = false, className = '' }) {
  return <PageLayout className={`a1-template-catalog${workspace ? ' a1-template-workspace' : ''} ${className}`} viewportHeight={viewportHeight} stickyHeader={stickyHeader} sidebar={sidebar} aside={aside}
    header={<TopHeader role="presentation" logo={<Heading as="span" size="sm">{brand}</Heading>} logoHref="#template-main"
      navItems={minimal ? [] : [{ id: 'overview', label: 'Overview', href: '#template-main' }, ...(showFooter ? [{ id: 'support', label: 'Support', href: '#template-footer' }] : [])]} />}
    footer={showFooter && <Section as="div" id="template-footer" padding={footerPadding} contentWidth={footerContentWidth} borderSize="xs" borderSides={['top']}>
      <Stack direction="row" justify="between" gap="sm" wrap><Paragraph size="sm" color="muted">© 2026 {brand} · Example service</Paragraph><Link href="#template-main">Back to top</Link></Stack>
    </Section>}
  ><div id="template-main" tabIndex={-1} className={workspace ? 'a1-template-workspace__body' : undefined}>{children}</div></PageLayout>
}

export function Intro({ title, children, align }) {
  return <Stack gap="sm"><Heading as="h1" size="xl" align={align}>{title}</Heading>{children && <Paragraph align={align}>{children}</Paragraph>}</Stack>
}

export function Region({ title, children, headingAlign, ...props }) {
  return <Section padding="none" gap="md" tabIndex={props.id ? -1 : undefined} {...props}>{title && <Heading as="h2" size="md" align={headingAlign}>{title}</Heading>}{children}</Section>
}

export function Columns({ weights = [1, 1], children }) {
  const total = weights.reduce((sum, value) => sum + value, 0)
  return <Grid columns={{ xs: 1, md: total }} gap="lg" alignItems="start">{React.Children.toArray(children).map((child, index) => <GridItem key={index} span={{ xs: 1, md: weights[index] }}>{child}</GridItem>)}</Grid>
}

export function Photo({ forest = false, caption }) {
  return <Figure src={forest ? forestPhoto : valleyPhoto} alt={forest ? 'Textured redwood trunks beneath a canopy of branches.' : 'Granite cliffs above a forest in Yosemite Valley.'} caption={caption} aspectRatio="16:9" radius="sm" />
}

export const resources = [
  { title: 'Find a trail for your first visit', body: 'Compare short walks, quiet viewpoints and routes with step-free access.', icon: 'hiking' },
  { title: 'Plan a day at the coast', body: 'Check tide times, pack a picnic and discover the shoreline at your own pace.', icon: 'water' },
  { title: 'Join a community walk', body: 'Meet local guides for a relaxed introduction to your neighborhood’s green spaces.', icon: 'groups' },
  { title: 'Borrow an adventure kit', body: 'Try binoculars, walking poles and field guides before buying your own.', icon: 'backpack' },
  { title: 'Make a weekend of it', body: 'Simple itineraries connect places to stay, local food and memorable views.', icon: 'weekend' },
  { title: 'Explore with children', body: 'Discover short loops, nature activities and places to stop for a snack.', icon: 'family_restroom' },
]

export function ResourceCards({ limit = 3 }) {
  return <Grid columns={{ xs: 1, sm: 2, lg: 3 }} gap="md">{resources.slice(0, limit).map(item => <GridItem key={item.title}><Card as="article" icon={item.icon}><Stack gap="sm"><Heading as="h3" size="sm">{item.title}</Heading><Paragraph>{item.body}</Paragraph></Stack></Card></GridItem>)}</Grid>
}

export function Summary({ items }) {
  return <DefinitionList labelWidth="fixed" items={items.map(([label, value]) => ({ label, value }))} />
}

export function DemoAction({ children, message = 'Your changes have been saved in this example.' }) {
  const [done, setDone] = useState(false)
  return <Stack gap="sm"><Button onClick={() => setDone(true)}>{children}</Button>{done && <Paragraph role="status">{message}</Paragraph>}</Stack>
}

export function DemoForm({ children, submit = 'Save changes', success = 'Your changes have been saved in this example.', reset = false, submitSize }) {
  const [done, setDone] = useState(false)
  return <Stack as="form" gap="md" onSubmit={event => { event.preventDefault(); setDone(true) }} onReset={() => setDone(false)}>{children}{reset ? <ButtonContainer align="start"><Button type="submit" size={submitSize}>{submit}</Button><Button type="reset" variant="secondary">Reset</Button></ButtonContainer> : <Button type="submit" size={submitSize}>{submit}</Button>}{done && <Paragraph role="status">{success}</Paragraph>}</Stack>
}

export function ContactFields() {
  return <><TextField label="Full name" name="name" autoComplete="name" required defaultValue="Alex Morgan" /><TextField label="Email address" name="email" type="email" autoComplete="email" required defaultValue="alex@example.com" /></>
}

export function EventStream({ dividers = false, ordered = true }) {
  const list = ordered && !dividers
  return <Stack as={!list ? 'div' : 'ol'} gap="lg">{[
    ['Today, 10:42 a.m.', 'Application approved', 'Priya Shah approved the community garden booking.'],
    ['Today, 9:18 a.m.', 'Documents reviewed', 'The site plan and accessibility checklist are complete.'],
    ['Yesterday, 3:30 p.m.', 'Application received', 'Alex Morgan submitted the request for Riverside Park.'],
  ].map(([time, title, body], index) => <React.Fragment key={title}>{dividers && index > 0 && <Divider space="none" />}<Stack as={list ? 'li' : 'article'} gap="xs"><Paragraph size="sm" color="muted">{time}</Paragraph><Heading as="h3" size="sm">{title}</Heading><Paragraph>{body}</Paragraph></Stack></React.Fragment>)}</Stack>
}
