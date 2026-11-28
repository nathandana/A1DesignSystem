import { categoryTreeId, experimentTree, templateTree } from './experiments.js'

// Reuse the sidebar's registry, ordering and search vocabulary. Hidden studies
// are excluded by experimentTree; new experiments appear without menu edits.
export function experimentMenu(search = '', path = '/') {
  const groups = experimentTree(search).filter(group => group.id !== categoryTreeId('templates'))
  const matches = groups.flatMap(group => group.children)
    .sort((a, b) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base', numeric: true }))
  const link = item => ({ id: item.id, label: item.label, icon: item.icon, href: item.href, active: item.href === path })
  return {
    matches,
    items: [
      { id: 'all-experiments', label: 'All experiments', icon: 'science', href: '/', active: path === '/' },
      ...(matches.length ? [{ divider: true }] : []),
      ...(search.trim() ? matches.map(link) : groups.map(group => ({
        id: group.id, label: group.label, icon: group.icon,
        active: group.href === path || group.children.some(item => item.href === path),
        items: [{ id: `${group.id}-overview`, label: group.label, icon: group.icon, href: group.href, active: group.href === path }, ...group.children.map(link)],
      }))),
    ],
  }
}

export function templateMenu(path = '/') {
  return [
    { id: 'all-templates', label: 'All templates', icon: 'view_quilt', href: '/templates', active: path === '/templates' },
    { divider: true },
    ...templateTree().map(group => ({ id: group.id, label: group.label, icon: group.icon, href: group.href, active: path === group.href || group.children.some(item => item.href === path), items: group.children.map(item => ({ ...item, active: item.href === path })) })),
  ]
}
