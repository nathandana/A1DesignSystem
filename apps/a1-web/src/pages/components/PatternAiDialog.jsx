import { useState } from 'react'
import { Banner, Button, Dialog, Paragraph, Stack, TextareaField } from '@gtivr4/a1-design-system-react'
import { validatePatterns } from '../../../../../packages/react/src/patterns/patternValidation.js'
import { supabase } from '../../lib/supabase.js'
import { useT } from '../../labels/useT.js'

export function PatternAiDialog({ detail, config, setConfig }) {
  const t = useT()
  const label = key => t(`patternAi.${key}`)
  const [open, setOpen] = useState(false)
  const [description, setDescription] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  async function submit() {
    setBusy(true)
    setError('')
    try {
      const { data } = await supabase?.auth.getSession() ?? {}
      if (!data?.session?.access_token) { setError(label('signIn')); return }
      const node = detail.toJson(config).node
      const response = await fetch('/.netlify/functions/configure-pattern', {
        method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ description, node }),
      })
      const result = await response.json()
      if (!response.ok) { setError(label(result.error === 'forbidden' ? 'adminOnly' : result.error === 'unavailable' ? 'unavailable' : 'failed')); return }
      if (!result.accepted) { setError(result.reason || label('incompatible')); return }
      if (result.node?.type !== node.type || result.node?.id !== node.id || !validatePatterns(result.node).valid) { setError(label('failed')); return }
      setConfig(current => ({ ...detail.fromJson(result.node), utilities: current.utilities }))
      setOpen(false)
    } catch { setError(label('failed')) } finally { setBusy(false) }
  }
  return <>
    <Button variant="secondary" size="sm" icon="auto_awesome" onClick={() => { setError(''); setOpen(true) }}>{label('button')}</Button>
    <Dialog aria-label={label('title')} open={open} onClose={() => { if (!busy) setOpen(false) }} title={label('title')} footer={<><Button variant="secondary" disabled={busy} onClick={() => setOpen(false)}>{label('cancel')}</Button><Button disabled={busy || !description.trim()} onClick={submit}>{busy ? label('working') : label('apply')}</Button></>}>
      <Stack gap="md">
        <Paragraph>{label('help')}</Paragraph>
        <TextareaField label={label('description')} value={description} maxLength={2000} onChange={event => setDescription(event.target.value)} />
        {busy && <Paragraph role="status">{label('working')}</Paragraph>}
        {error && <Banner status="error" title={label('error')}>{error}</Banner>}
      </Stack>
    </Dialog>
  </>
}
