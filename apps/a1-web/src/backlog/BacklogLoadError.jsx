import { useState } from 'react'
import { Banner, Button, Paragraph, Stack } from '@gtivr4/a1-design-system-react'
import { useT } from '../labels/useT'
import { useBacklog } from './BacklogContext'

export function BacklogLoadError() {
  const t = useT()
  const backlog = useBacklog()
  const [retrying, setRetrying] = useState(false)
  if (!backlog?.loadError) return null
  const error = backlog.loadError
  const retry = async () => {
    setRetrying(true)
    try { await backlog.refresh() } finally { setRetrying(false) }
  }
  return (
    <Banner status="error" title={t('app.backlog.loadError', 'Backlog could not be loaded')}>
      <Stack gap="sm">
        <Paragraph size="sm">{t('app.backlog.loadErrorHelp', 'Try again to refresh the backlog. Previously loaded tickets remain available.')}</Paragraph>
        <Paragraph as="code" size="sm">{[error.operation, error.code, error.status].filter(Boolean).join(' · ')}</Paragraph>
        <Button variant="secondary" size="sm" loading={retrying} disabled={retrying} onClick={retry}>
          {t('app.backlog.retryLoad', 'Try again')}
        </Button>
      </Stack>
    </Banner>
  )
}
