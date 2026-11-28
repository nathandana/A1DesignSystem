import React, { useState } from 'react'
import { Button, Card, Figure, Grid, Heading, HeadingMark, MessageBadge, Paragraph, SelectField, Stack } from '@gtivr4/a1-design-system-react'
import './templates.css'
import { TemplateSection as Section } from './TemplateSection.jsx'
import { TemplateHeader as SiteHeader } from './TemplateHeader.jsx'

const images = {
  home: 'https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1800&q=80',
  homeTwo: 'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1000&q=80',
  homeThree: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1000&q=80',
  restaurant: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1800&q=80',
  food: 'https://images.unsplash.com/photo-1547592180-85f173990554?auto=format&fit=crop&w=1000&q=80',
  dining: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1000&q=80',
  care: 'https://images.unsplash.com/photo-1629909613654-28e377c37b09?auto=format&fit=crop&w=1200&q=80',
  movement: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=1800&q=80',
  gathering: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?auto=format&fit=crop&w=1800&q=80',
}

function SiteFooter({ brand, description }) {
  return <footer className="a1-template__footer"><Stack direction={{xs:'column',md:'row'}} gap={24} justify="between"><Stack gap={8}><Heading as="h2" size="md">{brand}</Heading><Paragraph>{description}</Paragraph></Stack><a href="#top">Back to top ↑</a></Stack></footer>
}
function ImageHero({ eyebrow, title, description, image, primary, secondary }) {
  return <Section templateSlot={0} as="section" height="hero" padding={{xs:'md',lg:'lg'}} contentWidth="xl" backgroundImage={image} backgroundOverlay="darken" backgroundOverlayStrength="lg" inverse
    style={{ backgroundColor: 'var(--component-section-background-overlay-darken)', '--semantic-color-text-default': 'var(--base-color-neutral-0)' }}>
    <Stack gap={24} align="start" className="a1-service-template__hero-copy">
      <Paragraph size="sm" weight="semibold">{eyebrow}</Paragraph>
      <Heading as="h1" type="display" size={{xs:'xl',lg:'jumbo'}} textWrap="balance">{title}</Heading>
      <Paragraph size="lg">{description}</Paragraph>
      <Stack direction="row" gap={12} wrap><Button as="a" href={primary[1]} size="lg">{primary[0]}</Button><Button as="a" href={secondary[1]} variant="secondary" size="lg">{secondary[0]}</Button></Stack>
    </Stack>
  </Section>
}
function IntroBlock({ eyebrow, title, description }) {
  return <Stack gap={12}><Paragraph color="accent" weight="semibold" size="sm">{eyebrow}</Paragraph><Heading as="h2" type="display" size="lg">{title}</Heading>{description && <Paragraph>{description}</Paragraph>}</Stack>
}
function FeatureCards({ items }) {
  return <Grid columns={{xs:1,sm:2,lg:3}} gap={24}>{items.map(([icon,title,description]) => <Card key={title} icon={icon}><Stack gap={12}><Heading as="h3" size="md">{title}</Heading><Paragraph color="muted">{description}</Paragraph></Stack></Card>)}</Grid>
}
const homes = [
  { title:'Garden house', type:'House', location:'Westbrook', details:'3 bedrooms · 2 bathrooms', alt:'Modern house with a swimming pool', image:images.home },
  { title:'Parkside apartment', type:'Apartment', location:'North Common', details:'2 bedrooms · 2 bathrooms', alt:'Open-plan living room and kitchen', image:images.homeTwo },
  { title:'Courtyard residence', type:'House', location:'East Grove', details:'4 bedrooms · 3 bathrooms', alt:'Modern home overlooking a lawn', image:images.homeThree },
]
export function HavenTemplate({ demoState }) {
  const [localType, setLocalType] = useState('all')
  const type = demoState?.propertyType ?? localType
  const setType = demoState?.setPropertyType ?? setLocalType
  const shown = type === 'all' ? homes : homes.filter(home => home.type === type)
  return <div className="a1-template a1-service-template" id="top"><SiteHeader brand="⌂ Haven House" links={[["Homes",'#homes'],['Neighborhoods','#neighborhoods'],['Our team','#team'],['Contact','#contact']]} action={['Meet the team','#team']} />
    <main><ImageHero eyebrow="LOCAL KNOWLEDGE, PERSONAL SERVICE" title="A place to put down roots." description="Explore distinctive homes and find the neighborhood that feels right for you." image={images.home} primary={['Explore homes','#homes']} secondary={['Our approach','#team']} />
      <Section templateSlot={1} id="homes" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="PLACES TO DISCOVER" title="A few homes to get you started." description="Browse this sample collection by property type." /><SelectField label="Property type" value={type} onChange={event => setType(event.target.value)}><option value="all">All property types</option><option value="House">House</option><option value="Apartment">Apartment</option></SelectField><Grid columns={{xs:1,sm:2,lg:3}} gap={24}>{shown.map(home => <Card key={home.title}><Stack gap={16}><Figure src={home.image} alt={home.alt} aspectRatio="4:3" radius="md" /><Paragraph color="accent">{home.location} · {home.type}</Paragraph><Heading as="h3" size="md">{home.title}</Heading><Paragraph color="muted">{home.details}</Paragraph></Stack></Card>)}</Grid><Paragraph size="sm" color="muted" role="status">Showing {shown.length} {shown.length === 1 ? 'sample home' : 'sample homes'}.</Paragraph></Stack></Section>
      <Section templateSlot={2} id="neighborhoods" surface="panel" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="FIND YOUR CORNER" title="Every neighborhood has a story." /><FeatureCards items={[["park",'North Common','Leafy paths, independent shops and room to unwind.'],['water','Westbrook','A relaxed waterside community with a lively center.'],['forest','East Grove','Quiet streets and green spaces close to town.']]} /></Stack></Section>
      <Section templateSlot={3} id="team" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={24}><IntroBlock eyebrow="PEOPLE FIRST" title="A thoughtful guide for your next move." description="Our local team brings clear advice and a personal touch to every conversation." /><Button as="a" href="#contact">Get in touch</Button></Stack></Section></main><div id="contact"><SiteFooter brand="Haven House" description="Local insight for wherever life takes you." /></div></div>
}
export function JuniperTemplate() {
  return <div className="a1-template a1-service-template" id="top"><SiteHeader brand="✳ Juniper Table" links={[["Menu",'#menu'],['Our kitchen','#kitchen'],['Visit','#visit']]} action={['Plan a visit','#visit']} />
    <main><ImageHero eyebrow="A NEIGHBORHOOD TABLE" title="Good things happen around the table." description="A welcoming dining room, thoughtful seasonal cooking and plenty of reasons to linger." image={images.restaurant} primary={['Explore the menu','#menu']} secondary={['Find us','#visit']} />
      <Section templateSlot={1} id="kitchen" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:2}} gap={64} alignItems="center"><Stack gap={24}><IntroBlock eyebrow="OUR KITCHEN" title="A menu shaped by the season." description="We bring local produce and a little curiosity to every plate, changing our menu as the seasons unfold." /><Button as="a" href="#menu" variant="secondary">See what’s cooking</Button></Stack><Figure src={images.food} alt="A bowl of freshly prepared food" aspectRatio="4:3" radius="lg" /></Grid></Section>
      <Section templateSlot={2} id="menu" surface="panel" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="FROM THE KITCHEN" title="A taste of what we love." description="A few sample dishes to make your mouth water." /><Grid columns={{xs:1,sm:2,lg:3}} gap={24}>{[['Roasted squash','Herbs, toasted seeds and cultured cream.'],['Market greens','Citrus dressing and crisp garden vegetables.'],['Slow-braised mushrooms','Warm grains and a savory pan sauce.']].map(([title,detail])=><Card key={title}><Stack gap={12}><Heading as="h3" size="md">{title}</Heading><Paragraph color="muted">{detail}</Paragraph></Stack></Card>)}</Grid></Stack></Section>
      <Section templateSlot={3} id="visit" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:2}} gap={64} alignItems="center"><Figure src={images.dining} alt="A table set for dinner" aspectRatio="4:3" radius="lg" /><Stack gap={24}><IntroBlock eyebrow="COME BY" title="Pull up a chair." description="Join us for a relaxed meal and the pleasure of good company." /><Paragraph>Tuesday–Saturday · Dinner service</Paragraph><a href="mailto:hello@example.com">Contact the team →</a></Stack></Grid></Section></main><SiteFooter brand="Juniper Table" description="Seasonal food, shared generously." /></div>
}
export function KindredTemplate() {
  return <div className="a1-template a1-service-template" id="top"><div className="a1-template__announcement">A welcoming practice for every stage of life</div><SiteHeader brand="✳ Kindred Dental" links={[["Care",'#care'],['Our approach','#approach'],['Visit','#visit']]} action={['Meet the practice','#visit']} />
    <main><Section templateSlot={0} surface="info" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Grid columns={{xs:1,md:2}} gap={64} alignItems="center"><Stack gap={24} align="start"><MessageBadge status="info" subtle icon={null}>Here for your whole family</MessageBadge><Heading as="h1" type="display" size={{xs:'xl',lg:'jumbo'}} textWrap="balance">Care that starts with <HeadingMark variant="underline">listening.</HeadingMark></Heading><Paragraph size="lg">From routine visits to more involved care, we take time to understand what matters to you.</Paragraph><Stack direction="row" gap={12} wrap><Button as="a" href="#care" size="lg">Explore our care</Button><Button as="a" href="#visit" variant="secondary" size="lg">Visit the practice</Button></Stack></Stack><Figure src={images.care} alt="A bright dental treatment room" aspectRatio="4:3" radius="lg" /></Grid></Section>
      <Section templateSlot={1} id="care" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="HOW WE CAN HELP" title="Support for healthier smiles." description="A sample of services a practice might offer." /><FeatureCards items={[["health_and_safety",'Preventive visits','Regular checkups and care tailored to your needs.'],['child_care','Care for children','A gentle introduction to lifelong dental habits.'],['healing','Restorative care','Practical options explained clearly and thoughtfully.'],['auto_awesome','Cosmetic care','Personalized choices for a confident smile.'],['medical_services','Urgent concerns','Guidance when you need to know what to do next.'],['support_agent','Patient support','A team ready to answer your questions.']]} /></Stack></Section>
      <Section templateSlot={2} id="approach" surface="panel" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={24}><IntroBlock eyebrow="OUR APPROACH" title="A little more time. A lot more care." description="We explain your options, welcome your questions and make room for what helps you feel comfortable." /><FeatureCards items={[["forum",'Clear conversations','Understand each step before making a decision.'],['accessibility_new','Accessible spaces','Thoughtful details to make visits easier.'],['schedule','Flexible appointments','Options designed around real life.']]} /></Stack></Section>
      <Section templateSlot={3} id="visit" padding="lg" contentWidth="xl"><Stack gap={16}><Heading as="h2" type="display" size="lg">Let’s talk about your next visit.</Heading><a href="mailto:hello@example.com">Contact the practice →</a></Stack></Section></main><SiteFooter brand="Kindred Dental" description="Considerate care, at every age." /></div>
}
export function MotionYardTemplate() {
  return <div className="a1-template a1-service-template" id="top"><SiteHeader brand="◆ Motion Yard" links={[["Classes",'#classes'],['Schedule','#schedule'],['Community','#community']]} action={['Explore classes','#classes']} />
    <main><ImageHero eyebrow="A PLACE TO MOVE TOGETHER" title={<>Make strength<br /><HeadingMark>your own.</HeadingMark></>} description="Find your pace, build confidence and show up for yourself alongside a supportive community." image={images.movement} primary={['Explore classes','#classes']} secondary={['View schedule','#schedule']} />
      <Section templateSlot={1} id="classes" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="FIND YOUR THING" title="Movement for every kind of day." /><FeatureCards items={[["fitness_center",'Strength','Build a strong foundation with guided lifting.'],['directions_run','Conditioning','Find your rhythm in an energizing group session.'],['self_improvement','Mobility','Make space to stretch, recover and reset.']]} /></Stack></Section>
      <Section templateSlot={2} id="schedule" surface="panel" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={24}><IntroBlock eyebrow="SAMPLE TIMETABLE" title="Make room for movement." description="A sample week to show how a class schedule can be presented." /><Grid columns={{xs:1,md:3}} gap={16}>{[['Monday','7:00 am','Strength'],['Wednesday','6:00 pm','Conditioning'],['Saturday','9:00 am','Mobility']].map(([day,time,name])=><Card key={day}><Stack gap={8}><Paragraph color="muted">{day} · {time}</Paragraph><Heading as="h3" size="md">{name}</Heading><Paragraph>All levels welcome</Paragraph></Stack></Card>)}</Grid></Stack></Section>
      <Section templateSlot={3} id="community" padding="lg" contentWidth="xl"><Stack gap={24}><IntroBlock eyebrow="BETTER TOGETHER" title="However you move, you belong here." description="Progress looks different for everyone. We’re here to help you find yours." /><a href="mailto:hello@example.com">Talk to our team →</a></Stack></Section></main><SiteFooter brand="Motion Yard" description="A welcoming place to get moving." /></div>
}
export function GatherworksTemplate() {
  return <div className="a1-template a1-service-template" id="top"><SiteHeader brand="✳ Gatherworks" links={[["Program",'#program'],['Speakers','#speakers'],['Visit','#visit']]} action={['Explore the program','#program']} />
    <main><Section templateSlot={0} padding={{xs:'md',lg:'lg'}} contentWidth="lg" align="center" gradient="accent" gradientPosition="top"><Stack gap={32} align="center" className="a1-template__center">
      <MessageBadge status="info" subtle icon={null}>A TWO-DAY CREATIVE EXCHANGE · MAY 2027</MessageBadge>
      <Heading as="h1" type="display" size={{xs:'xl',lg:'jumbo'}} align="center" textWrap="balance">Ideas are better<br /><HeadingMark>in good company.</HeadingMark></Heading>
      <Paragraph size="lg">A gathering for curious people making useful things, sharing lessons and finding new collaborators.</Paragraph>
      <Stack direction="row" gap={12} wrap justify="center"><Button as="a" href="#program" size="lg" icon="arrow_forward" iconPosition="end">Explore the program</Button><Button as="a" href="#speakers" variant="secondary" size="lg">Meet the speakers</Button></Stack>
      <Figure src={images.gathering} alt="People attending a conference" aspectRatio="16:9" radius="lg" />
    </Stack></Section>
      <Section templateSlot={1} id="program" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="THE PROGRAM" title="Two days of learning out loud." description="A sample program of conversations, practical sessions and time to meet." /><Grid columns={{xs:1,md:2}} gap={24}>{[['Day one','Listen and imagine','Talks and conversations about the work ahead.'],['Day two','Make and share','Small-group sessions built around trying things together.']].map(([day,title,detail])=><Card key={day}><Stack gap={16}><Paragraph color="accent" weight="semibold">{day}</Paragraph><Heading as="h3" size="lg">{title}</Heading><Paragraph>{detail}</Paragraph></Stack></Card>)}</Grid></Stack></Section>
      <Section templateSlot={2} id="speakers" surface="panel" padding={{xs:'md',lg:'lg'}} contentWidth="xl"><Stack gap={32}><IntroBlock eyebrow="PEOPLE AND PERSPECTIVES" title="Meet the voices in the room." /><FeatureCards items={[["person",'Alex Rivera','Designing for participation'],['person','Nia Brooks','Building tools with care'],['person','Samir Patel','Making space for experimentation']]} /></Stack></Section>
      <Section templateSlot={3} id="visit" padding="lg" contentWidth="xl"><Stack gap={24}><IntroBlock eyebrow="JOIN THE CONVERSATION" title="Come curious. Leave connected." description="This sample event is a starting point for your own gathering." /><a href="mailto:hello@example.com">Contact the organizers →</a></Stack></Section></main><SiteFooter brand="Gatherworks" description="An exchange for people who make things." /></div>
}
export const serviceTemplates = { haven: HavenTemplate, juniper: JuniperTemplate, kindred: KindredTemplate, motion: MotionYardTemplate, gatherworks: GatherworksTemplate }
