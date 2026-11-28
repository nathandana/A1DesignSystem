import breakpoints from '../../../../system/tokens/breakpoint.json'
import { viewportSize } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'

// The shared SM device is landscape-phone sized (740px), above A1's SM range.
// Template breakpoint controls must preview the breakpoint named on the button.
export function templateViewportSize(value) {
  const size = viewportSize(value)
  return value === 'sm' ? { ...size, width: parseFloat(breakpoints.breakpoint.sm.max.$value) } : size
}
