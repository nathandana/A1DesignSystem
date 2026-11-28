import { Slider } from '@gtivr4/a1-design-system-react'

// Section's optional size props, in the same order as its configurator.
// The empty stop omits the prop: no gap or no content-width constraint.
export const GAP_VALUES = ['', 'xs', 'sm', 'md', 'lg', 'xl']
export const CONTENT_WIDTH_VALUES = ['', 'xs', 'sm', 'md', 'lg', 'xl', '2xl']

const scales = {
  gap: { label: 'Gap', values: GAP_VALUES },
  contentWidth: { label: 'Content width', values: CONTENT_WIDTH_VALUES },
}

export function SectionSizeControl({ property, value, onChange }) {
  const { label, values } = scales[property]
  return <Slider
    label={label}
    size="compact"
    variant="subtle"
    detents={values.map((value, index) => ({ value: index, label: value ? value.charAt(0).toUpperCase() + value.slice(1) : '--' }))}
    value={Math.max(0, values.indexOf(value))}
    onChange={index => onChange(values[index])}
  />
}
