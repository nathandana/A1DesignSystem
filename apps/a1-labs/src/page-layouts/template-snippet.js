import { PAGE_LAYOUTS, templateGrid } from './PageTemplate.jsx'
import { area, block, pageShell } from '../template-categories/layout-snippets.js'

const responsive = value => `{ ${Object.entries(value).map(([key, number]) => `${key}: ${number}`).join(', ')} }`
const prop = (name, value) => typeof value === 'number' ? `${name}={${value}}` : `${name}=${JSON.stringify(value)}`

export function templateSnippet({ layout, gap, contentWidth, proportions }) {
  const selected = PAGE_LAYOUTS.find(item => item.value === layout) ?? PAGE_LAYOUTS[0]
  const width = contentWidth === 'full' ? undefined : contentWidth
  const grid = templateGrid(selected, proportions)
  const columns = grid.spans.map((span, index) => block('GridItem', `span={${responsive(span)}}`,
    block('Section', `as="${selected.aside === index ? 'aside' : 'div'}" padding="none"`,
      area(selected.aside === index ? 'Sidebar content' : `Column ${index + 1} content`)))).join('\n')
  const content = `${area('Page title and introduction')}\n${selected.count === 1 ? area('Main content') : block('Grid', `columns={${responsive(grid.columns)}} gap="lg" alignItems="start"`, columns)}`
  return pageShell(block('Section', [
    'padding={{ xs: "sm", md: "md" }}',
    width && prop('contentWidth', width),
    gap && prop('gap', gap),
  ].filter(Boolean).join(' '), content), { width: width ?? '' })
}
