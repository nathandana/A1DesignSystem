import React from 'react'
import { Button, TopHeader } from '@gtivr4/a1-design-system-react'

export function TemplateHeader({ brand, links, action, dark = false }) {
  const navItems = links.map(([label, href]) => ({ id: href, label, href }))
  if (action) navItems.push({ id: 'header-action', label: action[0], href: action[1], mobileOnly: true })
  return <TopHeader className="a1-template-header" logoText={brand} logoHref="#top" navItems={navItems}
    endContent={action && <Button as="a" href={action[1]} variant={dark ? 'secondary' : 'primary'} size="sm">{action[0]}</Button>} />
}
