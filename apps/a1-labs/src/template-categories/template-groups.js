import { templateCategories } from './catalog.js'
import { catalogTemplates } from '../templates/catalogTemplates.js'

export const templateGroups = [
  ...templateCategories.map(({ key, title, icon }) => ({ key, title, icon })),
  { key: 'business', title: 'Business & services', icon: 'business' },
  { key: 'portfolio', title: 'Portfolios & personal', icon: 'person' },
]
const categoryGroups = {
  Community:'landing', Documentation:'editorial', Editorial:'editorial', 'Personal portfolio':'portfolio', Travel:'business', Education:'business', App:'landing', 'Professional services':'business', 'Home services':'business', Wellness:'business', Photography:'portfolio', 'Personal event':'events', 'Developer blog':'editorial', Store:'business', Construction:'business', Coaching:'business',
}
const legacyGroups = {
  'template-relay':'landing', 'template-fieldwork-studio':'portfolio', 'template-store-overview':'dashboards', 'template-avery-chen':'portfolio', 'template-still-earth':'business', 'template-showcase':'landing', 'template-haven-house':'business', 'template-juniper-table':'business', 'template-kindred':'business', 'template-motion-yard':'business', 'template-gatherworks':'events', 'template-dayline':'landing', 'template-navigation-workspace':'editorial', 'page-layouts':'application',
}
export const templateGroupFor = item => item.templateGroup || legacyGroups[item.id] || categoryGroups[catalogTemplates.find(entry => `template-${entry.slug}` === item.id)?.category] || 'business'
export const templateGroupHref = key => `/templates/category/${key}`
