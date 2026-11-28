import React, { useState } from 'react'
import { Avatar, Button, Card, Grid, Heading, MessageBadge, Paragraph, Stack, TextareaField } from '@gtivr4/a1-design-system-react'
import { resolveLabel } from '../../../a1-web/src/labels/systemLabels.js'
import labels from '../../../../system/labels/template-agent.json'
import { TemplateHeader } from './TemplateHeader.jsx'
import { TemplateSection as Section } from './TemplateSection.jsx'

const t = key => resolveLabel(labels, 'en', `agentTemplate.${key}`)
const initialMessages = [{ id: 0, sender: 'agent', text: t('greeting') }]

export function useAgentTemplateState() {
  const [draft, setDraft] = useState('')
  const [messages, setMessages] = useState(initialMessages)
  return { draft, setDraft, messages, setMessages }
}

export function AgentTemplate({ demoState }) {
  const localState = useAgentTemplateState()
  const { draft, setDraft, messages, setMessages } = demoState?.agent ?? localState
  function send(event) {
    event.preventDefault()
    const text = draft.trim()
    if (!text) return
    setMessages(previous => [...previous, { id: previous.length, sender: 'you', text }, { id: previous.length + 1, sender: 'agent', text: t('reply') }])
    setDraft('')
  }
  return <div className="a1-template" id="top">
    <TemplateHeader brand="✦ Dayline" links={[[t('chat'), '#conversation'], [t('how'), '#how'], [t('trust'), '#trust']]} action={[t('start'), '#conversation']} />
    <main>
      <Section templateSlot={0} padding={{xs:'sm',lg:'md'}} contentWidth="md" gradient="accent" gradientPosition="top">
        <Stack gap={24}>
          <Stack gap={16} align="center" className="a1-template__center">
            <MessageBadge status="info" subtle icon={null}>{t('eyebrow')}</MessageBadge>
            <Heading as="h1" type="display" size={{xs:'lg',lg:'xl'}} align="center" textWrap="balance">{t('title')}</Heading>
            <Paragraph size="lg">{t('intro')}</Paragraph>
          </Stack>
          <Card id="conversation"><Stack gap={16}>
            <Stack direction="row" gap={12} align="center"><Avatar name={t('agent')} alt="" size="sm" /><Stack gap={4}><Heading as="h2" size="sm">{t('agent')}</Heading><Paragraph size="sm" color="muted">{t('demo')}</Paragraph></Stack></Stack>
            <Stack gap={16} role="log" aria-label={t('chat')} aria-live="polite" aria-relevant="additions" aria-atomic="false">
              {messages.map(message => <Card key={message.id} surface={message.sender === 'you' ? 'info' : 'panel'}><Stack gap={8}><Paragraph size="sm" weight="semibold">{message.sender === 'you' ? t('you') : t('agent')}</Paragraph><Paragraph>{message.text}</Paragraph></Stack></Card>)}
            </Stack>
            <Stack as="form" gap={12} onSubmit={send}>
              <TextareaField label={t('message')} rows="sm" value={draft} maxLength={1000} onChange={event => setDraft(event.target.value)} />
              <Stack direction="row" justify="end"><Button type="submit" icon="arrow_forward" iconPosition="end" disabled={!draft.trim()}>{t('send')}</Button></Stack>
            </Stack>
          </Stack></Card>
        </Stack>
      </Section>
      <Section templateSlot={1} id="how" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}>
        <Stack gap={12}><Paragraph color="accent" size="sm" weight="semibold">{t('howEyebrow')}</Paragraph><Heading as="h2" type="display" size="lg">{t('howTitle')}</Heading><Paragraph>{t('howIntro')}</Paragraph></Stack>
        <Grid columns={{xs:1,md:3}} gap={24}>
          {[['forum',t('step1'),t('step1Body')],['lightbulb',t('step2'),t('step2Body')],['task_alt',t('step3'),t('step3Body')]].map(([icon,title,body]) => <Card key={title} icon={icon}><Stack gap={12}><Heading as="h3" size="md">{title}</Heading><Paragraph color="muted">{body}</Paragraph></Stack></Card>)}
        </Grid>
      </Stack></Section>
      <Section templateSlot={2} id="trust" padding={{xs:'md',lg:'lg'}} contentWidth="lg" align="center"><Stack gap={24} align="center" className="a1-template__center"><Heading as="h2" type="display" size="lg">{t('trustTitle')}</Heading><Paragraph size="lg">{t('trustBody')}</Paragraph><Button as="a" href="#conversation" icon="arrow_forward" iconPosition="end">{t('start')}</Button></Stack></Section>
    </main>
    <footer className="a1-template__footer"><Stack direction={{xs:'column',md:'row'}} gap={24} justify="between"><Stack gap={8}><Heading as="h2" size="md">Dayline</Heading><Paragraph>{t('footer')}</Paragraph></Stack><a href="#top">{t('top')} ↑</a></Stack></footer>
  </div>
}
