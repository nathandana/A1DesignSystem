import React, { createContext, useContext } from 'react'
import { Divider, Section as A1Section } from '@gtivr4/a1-design-system-react'

export const TemplateSectionVariation = createContext('alternating')

// Slots are authored with each template, so treatments remain stable on rerender
// and when optional content or filters change.
export function TemplateSection({ templateSlot, children, ...props }) {
  const variation = useContext(TemplateSectionVariation)
  if (templateSlot == null) return <A1Section {...props}>{children}</A1Section>

  const image = Boolean(props.backgroundImage)
  const inverse = variation === 'contrast' ? (image ? templateSlot % 2 === 1 : Boolean(props.inverse) || templateSlot % 2 === 1) : Boolean(props.inverse)
  const treatment = image
    ? variation === 'contrast'
      ? { inverse, backgroundOverlay: inverse ? 'darken' : 'lighten', style: { ...props.style, backgroundColor: inverse ? 'var(--component-section-background-overlay-darken)' : 'var(--component-section-background-overlay-lighten)', '--semantic-color-text-default': inverse ? 'var(--base-color-neutral-0)' : 'var(--base-color-neutral-900)' } }
      : {}
    : { inverse, surface: variation === 'outlined' ? (templateSlot % 2 ? 'panel' : 'page') : variation === 'contrast' ? (inverse ? 'page' : 'accent') : (inverse ? props.surface || 'page' : ['page', 'panel', 'accent'][templateSlot % 3]) }
  const border = variation === 'outlined' ? { borderSize: 'xs', borderVariant: 'strong' } : {}
  const separator = templateSlot > 0 && variation !== 'alternating'
  const divider = separator && <Divider variant={variation === 'contrast' ? 'accent' : 'subtle'} space={image ? 'none' : 'sm'} />
  const section = <A1Section {...props} {...treatment} {...border} data-template-slot={templateSlot}>{!image && divider}{children}</A1Section>
  // Keep each image tile a single grid item when adding its separator.
  return image && separator ? <div>{divider}{section}</div> : section
}
