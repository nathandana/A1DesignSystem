import React, { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Canvas, CanvasFrame } from '@gtivr4/a1-design-system-react'
import { useFrameDocument } from '../../../a1-web/src/pages/components/detail/ResponsivePreviewFrame.jsx'
import { ResponsivePreviewContext } from '../../../a1-web/src/pages/components/detail/responsivePreview.js'
import './template-canvas.css'

// Device widths are CSS pixels, not design values. Bounds prevent unusably small
// frames and excessive memory use while still allowing custom breakpoint checks.
export const MIN_WIDTH = 320
export const MAX_WIDTH = 2560

function FullPageFrame({ width, viewportHeight, onMeasure, children }) {
  const [iframe, setIframe] = useState(null)
  const body = useFrameDocument(iframe, { viewportHeight })
  const [height, setHeight] = useState(viewportHeight)
  useEffect(() => {
    if (!body) return undefined
    const win = body.ownerDocument.defaultView
    const measure = () => {
      const content = body.querySelector('.a1-template')
      const next = Math.max(viewportHeight, Math.ceil((content ?? body).getBoundingClientRect().height))
      setHeight(next)
      onMeasure({ width, height: next })
    }
    measure()
    const observer = new win.ResizeObserver(measure)
    observer.observe(body)
    const content = body.querySelector('.a1-template')
    if (content) observer.observe(content)
    return () => observer.disconnect()
  }, [body, viewportHeight, width, onMeasure])
  return <>
    <iframe ref={setIframe} title="" aria-hidden="true" tabIndex={-1} inert className="a1-template-canvas__iframe" style={{ inlineSize: `${width}px`, blockSize: `${height}px` }} />
    {body && createPortal(<ResponsivePreviewContext.Provider value>{children}</ResponsivePreviewContext.Provider>, body)}
  </>
}

export function TemplateCanvas({ title, width, viewportHeight, label, children }) {
  const [measurement, setMeasurement] = useState(null)
  const canvas = useRef(null)
  const fittedWidth = useRef(null)
  const reportHeight = useCallback(value => setMeasurement(previous => previous?.width === value.width && previous.height === value.height ? previous : value), [])
  // CanvasFrame measures the whole page asynchronously. Use its own fit action
  // after the first measurement for each width; later changes do not steal zoom.
  useEffect(() => {
    if (!measurement || measurement.width !== width || fittedWidth.current === width) return undefined
    let second
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => {
        canvas.current?.querySelector('button[aria-label="Zoom to fit all nodes"]')?.click()
        fittedWidth.current = width
      })
    })
    return () => { cancelAnimationFrame(first); cancelAnimationFrame(second) }
  }, [measurement, width])
  return <div ref={canvas} className="a1-template-canvas">
    <Canvas aria-label={label} style={{ minHeight: 0 }} background="panel" gridType="dots" defaultZoom={0.2} defaultPan={{ x: 40, y: 40 }}>
      <CanvasFrame id="template-page" x={0} y={0} width={width} label={`${title} · ${width}px`}>
        <FullPageFrame width={width} viewportHeight={viewportHeight} onMeasure={reportHeight}>{children}</FullPageFrame>
      </CanvasFrame>
    </Canvas>
  </div>
}
