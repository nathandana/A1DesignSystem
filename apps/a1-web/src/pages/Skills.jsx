import { useEffect, useState } from 'react'
import { Accordion, Banner, Code, PageTitle, Paragraph, Section, Stack } from '@gtivr4/a1-design-system-react'
import { listSkills } from '../admin/userAdminApi.js'
import { useT } from '../labels/useT.js'

export function Skills({ onNavigate }) {
  const t = useT()
  const [skills, setSkills] = useState(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let active = true
    listSkills().then(result => {
      if (active) setSkills(result.skills)
    }).catch(() => {
      if (active) setError(true)
    })
    return () => { active = false }
  }, [])

  return <>
    <PageTitle title={t('app.skills.title', 'Skills')}
      description={t('app.skills.description', 'View the agent skills maintained in this repository.')}
      breadcrumb={[
        { label: t('app.page.admin', 'Administration'), href: '/admin', onClick: event => { event.preventDefault(); onNavigate?.('admin') } },
        { label: t('app.skills.title', 'Skills') },
      ]} />
    <Section contentWidth="lg" padding="lg">
      {error ? <Banner status="error" title={t('app.skills.error', 'Could not load skills')}>
        {t('app.skills.errorDetail', 'Check your connection and administrator session, then reload the page.')}
      </Banner> : skills === null ? <Paragraph>{t('app.skills.loading', 'Loading skills…')}</Paragraph> :
        skills.length === 0 ? <Paragraph>{t('app.skills.empty', 'No skills are available.')}</Paragraph> :
        <Stack gap="sm">{skills.map(skill => <Accordion key={skill.path} label={skill.path}>
          <Code variant="block" wrapping>{skill.content}</Code>
        </Accordion>)}</Stack>}
    </Section>
  </>
}
