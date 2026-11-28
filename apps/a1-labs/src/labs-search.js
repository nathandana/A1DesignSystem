import { templateGroups, templateGroupHref } from './template-categories/template-groups.js'
import { categoryHref, experimentCategories, experimentDisplayTitle, experimentTypes, listedEntries } from './experiments.js'

// Entries for the sitewide search overlay (a1-web's GlobalSearchDialog).
// Hidden experiments stay out, as in the gallery and sidebar.
const label = (list, id) => list.find(item => item.id === id)?.label ?? id

export const labsSearchEntries = [
  ...experimentCategories.filter(item => item.id !== 'templates').map(item => ({ id: `page-category-${item.id}`, title: item.label, category: 'Pages', description: `Browse ${item.label} experiments.`, keywords: ['category', 'experiments'], href: categoryHref(item.id) })),
  ...templateGroups.map(group => ({id:`page-template-group-${group.key}`,title:`${group.title} templates`,category:'Pages',description:`Browse ${group.title} templates.`,keywords:['templates',group.title],href:templateGroupHref(group.key)})),
  ...listedEntries.map(item => ({
    id: item.id,
    title: experimentDisplayTitle(item),
    category: item.category === 'templates' ? (templateGroups.find(group => group.key === item.templateGroup)?.title ?? 'Templates') : label(experimentCategories, item.category),
    description: item.description,
    keywords: [...item.types.map(id => label(experimentTypes, id)), ...(item.tags ?? [])],
    href: item.href,
  })),
  {
    id: 'page-templates', title: 'All templates', category: 'Pages',
    description: 'Browse reusable page templates with copyable code.',
    keywords: ['templates', 'layouts', 'starter'], href: '/templates',
  },
  {
    id: 'page-home',
    title: 'All experiments',
    category: 'Pages',
    description: 'Browse, search and sort every Labs experiment.',
    keywords: ['home', 'gallery', 'browse'],
    href: '/',
  },
  {
    id: 'page-about',
    title: 'About Labs',
    category: 'Pages',
    description: 'What Labs is and how it relates to the A1 Design System.',
    keywords: ['about', 'design system', 'playground'],
    href: '/about',
  },
  {
    id: 'page-release-notes',
    title: 'Release notes',
    category: 'Pages',
    description: 'What changed in Labs, newest first.',
    keywords: ['changelog', 'version', 'history', 'updates'],
    href: '/release-notes',
  },
]
