import { catalogTemplates } from './catalogTemplates.js'
import { documentation } from './navigationTemplateData.js'

// Portable A1 page definitions, authored from the same sample content as Labs.
// JSON has no React callbacks or element-valued slots, so interactive demos and
// custom visualizations are represented as static, editable A1 content.
const image = (id, width = 1200) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=${width}&q=80`
const images = {
  studio: image('photo-1497366811353-6870744d04b2'), desk: image('photo-1497366216548-37526070297c'),
  architecture: image('photo-1497366754035-f200968a6e72'), coffee: image('photo-1495474472287-4d71bcdd2085'),
  vase: image('photo-1597696929736-6d13bed8e6a8'), ceramics: image('photo-1536936812504-0e77dc3f0b40'), pottery: image('photo-1767039770798-89ed11c842d6'),
  home: image('photo-1600596542815-ffad4c1539a9', 1800), homeTwo: image('photo-1600607687939-ce8a6c25118c'), homeThree: image('photo-1600585154340-be6161a56a0c'),
  restaurant: image('photo-1517248135467-4c7edcad34c4', 1800), food: image('photo-1547592180-85f173990554'), dining: image('photo-1414235077428-338989a2e8c0'),
  care: image('photo-1629909613654-28e377c37b09'), movement: image('photo-1534438327276-14e5300c3a48', 1800), gathering: image('photo-1540575467063-178a50c2df87', 1800),
  laptop: image('photo-1496181133206-80ce9b88a853', 1800), headphones: image('photo-1505740420928-5e560c06d30e', 1800), camera: image('photo-1516035069371-29a1b244cc32', 1800), watch: image('photo-1523275335684-37898b6baf30'),
}

export function templatePageJson(experiment, variation = 'alternating') {
  let sequence = 0
  const node = (type, props = {}, children = [], text) => {
    const result = { id: `node-${++sequence}`, type }
    if (Object.keys(props).length) result.props = props
    if (text != null) result.content = { fallback: text }
    if (children.length) result.children = children
    return result
  }
  const heading = (text, as = 'h2', size = 'lg', display = false) => node('Heading', { as, size, ...(display ? { type: 'display' } : {}) }, [], text)
  const para = (text, props = {}) => node('Paragraph', props, [], text)
  const button = (text, href, variant = 'primary') => node('Button', { as: 'a', href, variant }, [], text)
  const stack = (children, props = {}) => node('Stack', { gap: 24, ...props }, children.filter(Boolean))
  const grid = (children, columns = { xs: 1, sm: 2, lg: 3 }) => node('Grid', { columns, gap: 24 }, children.filter(Boolean))
  const fig = (src, alt = '', aspectRatio = '4:3') => node('Figure', { src, alt, aspectRatio, radius: 'lg' })
  const card = (title, detail, extra = []) => node('Card', {}, [stack([heading(title, 'h3', 'md'), ...(detail ? [para(detail)] : []), ...extra])])
  const section = (slot, id, children, props = {}) => {
    const imageBackground = Boolean(props.backgroundImage)
    const inverse = variation === 'contrast' ? (imageBackground ? slot % 2 === 1 : Boolean(props.inverse) || slot % 2 === 1) : Boolean(props.inverse)
    const styling = imageBackground
      ? variation === 'contrast' ? { inverse, backgroundOverlay: inverse ? 'darken' : 'lighten' } : {}
      : { inverse, surface: variation === 'outlined' ? (slot % 2 ? 'panel' : 'page') : variation === 'contrast' ? (inverse ? 'page' : 'accent') : inverse ? props.surface || 'page' : ['page', 'panel', 'accent'][slot % 3] }
    const border = variation === 'outlined' ? { borderSize: 'xs', borderVariant: 'strong' } : {}
    return node('Section', { ...(id ? { id } : {}), padding: { xs: 'md', lg: 'lg' }, contentWidth: 'xl', ...props, ...styling, ...border }, children)
  }
  const header = (brand, links, action) => node('TopHeader', { id: 'top', logoText: brand, logoHref: '#top', navItems: [...links, ...(action ? [action] : [])].map(([label, href], index) => ({ id: `nav-${index}`, label, href })) })
  const footer = (brand, description, id = 'contact') => node('Section', { id, padding: { xs: 'md', lg: 'lg' }, contentWidth: 'xl' }, [stack([heading(brand, 'h2', 'md'), para(description), node('Link', { href: '#top' }, [], 'Back to top')])])
  const heroContent = (eyebrow, title, description, actions = [], centered = false, badge = false) => stack([
    eyebrow && (badge ? node('MessageBadge', { status: 'info', subtle: true }, [], eyebrow) : para(eyebrow, { size: 'sm', weight: 'semibold', ...(centered ? { align: 'center' } : {}) })),
    node('Heading', { as: 'h1', size: 'xl', type: 'display', ...(centered ? { align: 'center' } : {}) }, [], title),
    para(description, { size: 'lg', ...(centered ? { align: 'center' } : {}) }),
    actions.length && stack(actions.map(([label, href], i) => button(label, href, i ? 'secondary' : 'primary')), { direction: 'row', wrap: true, gap: 12, ...(centered ? { justify: 'center' } : {}) }),
  ], { align: centered ? 'center' : 'start' })
  const featureSection = (slot, id, eyebrow, title, description, items) => section(slot, id, [stack([
    eyebrow && para(eyebrow, { size: 'sm', weight: 'semibold' }), heading(title, 'h2', 'lg', true), description && para(description),
    grid(items.map(([name, detail]) => card(name, detail))),
  ])])
  const contactSection = (slot, id, title, description) => section(slot, id, [stack([heading(title, 'h2', 'lg', true), description && para(description), node('Link', { href: 'mailto:hello@example.com' }, [], 'Get in touch')])])
  const catalog = catalogTemplates.find(item => item.slug === experiment.template)
  let nodes
  if (catalog) {
    const e = catalog
    const hero = heroContent(e.eyebrow, e.heading, e.intro, [[e.primary, '#explore'], ['About this example', '#about']], e.layout === 'center', true)
    const photo = e.image && fig(image(e.image), e.alt)
    const product = node('Card', {}, [stack([heading(e.layout === 'docs' ? 'A simple starting point' : e.layout === 'journal' ? 'Make a little space to think.' : 'Example workspace', 'h2', 'md'), para(e.layout === 'docs' ? 'Example only: replace this with your own project setup and API details.' : e.layout === 'journal' ? 'Questions, observations and work in progress, gathered in one place.' : 'Sample data · A little more clarity.')])])
    let heroSection
    if (e.layout === 'immersive') heroSection = section(0, null, [hero], { height: 'hero', backgroundImage: image(e.image, 1800), backgroundOverlay: 'darken', backgroundOverlayStrength: 'lg', inverse: true })
    else if (e.layout === 'center') heroSection = section(0, null, [stack([hero, product])], { contentWidth: 'lg', gradient: 'accent', gradientPosition: 'top', align: 'center' })
    else if (e.layout === 'docs') heroSection = section(0, null, [grid([node('Card', {}, [stack([heading('In this guide', 'h2', 'sm'), node('Link', { href: '#explore' }, [], 'Getting started'), node('Link', { href: '#about' }, [], 'A closer look')])]), stack([hero, product])], { xs: 1, md: 2 })])
    else heroSection = section(0, null, [grid(e.layout === 'editorial' ? [photo, hero] : [hero, e.layout === 'product' || e.layout === 'journal' ? product : photo], { xs: 1, md: 2 })])
    nodes = [header(`✦ ${e.title}`, [[e.navLabel || 'Explore', '#explore'], ['About', '#about'], ['Contact', '#contact']], [e.primary, '#explore']), heroSection,
      featureSection(1, 'explore', e.category.toUpperCase(), e.section, e.sectionIntro, e.cards),
      section(2, 'about', [grid([stack([heading(e.story, 'h2', 'lg', true), para(e.detail, { size: 'lg' }), button('Get in touch', '#contact', 'secondary')]), e.image ? fig(image(e.image), '', '16:9') : card('A starting point for your ideas', 'Replace the sample information with content that fits your project.')], { xs: 1, md: 2 })]),
      footer(e.title, 'Sample content for an A1 template.')]
  } else {
    nodes = buildOriginal(experiment.template, { node, heading, para, button, stack, grid, fig, card, section, header, footer, heroContent, featureSection, contactSection })
  }
  if (!nodes) throw new Error(`No A1 page definition for ${experiment.template}`)
  return { schemaVersion: '1.1.0', page: { id: experiment.id, name: experiment.title, layout: { type: 'PageLayout', regions: [{ id: 'main', nodes }] } } }
}

function buildOriginal(template, a) {
  const { node, heading, para, button, stack, grid, fig, card, section, header, footer, heroContent, featureSection, contactSection } = a
  const simple = {
    haven: {
      brand: 'Haven House', links: [['Homes', '#homes'], ['Neighborhoods', '#neighborhoods'], ['Our team', '#team'], ['Contact', '#contact']],
      eyebrow: 'LOCAL KNOWLEDGE, PERSONAL SERVICE', title: 'A place to put down roots.', intro: 'Explore distinctive homes and find the neighborhood that feels right for you.', image: images.home,
      actions: [['Explore homes', '#homes'], ['Our approach', '#team']],
      sections: [
        { id: 'homes', eyebrow: 'PLACES TO DISCOVER', title: 'A few homes to get you started.', intro: 'Browse this sample collection by property type.', cards: [['Garden house', 'Westbrook · House · 3 bedrooms · 2 bathrooms', images.home], ['Parkside apartment', 'North Common · Apartment · 2 bedrooms · 2 bathrooms', images.homeTwo], ['Courtyard residence', 'East Grove · House · 4 bedrooms · 3 bathrooms', images.homeThree]] },
        { id: 'neighborhoods', eyebrow: 'FIND YOUR CORNER', title: 'Every neighborhood has a story.', cards: [['North Common', 'Leafy paths, independent shops and room to unwind.'], ['Westbrook', 'A relaxed waterside community with a lively center.'], ['East Grove', 'Quiet streets and green spaces close to town.']] },
        { id: 'team', eyebrow: 'PEOPLE FIRST', title: 'A thoughtful guide for your next move.', intro: 'Our local team brings clear advice and a personal touch to every conversation.' },
      ], footer: 'Local insight for wherever life takes you.',
    },
    juniper: {
      brand: 'Juniper Table', links: [['Menu', '#menu'], ['Our kitchen', '#kitchen'], ['Visit', '#visit']], eyebrow: 'A NEIGHBORHOOD TABLE', title: 'Good things happen around the table.', intro: 'A welcoming dining room, thoughtful seasonal cooking and plenty of reasons to linger.', image: images.restaurant,
      actions: [['Explore the menu', '#menu'], ['Find us', '#visit']], sections: [
        { id: 'kitchen', eyebrow: 'OUR KITCHEN', title: 'A menu shaped by the season.', intro: 'We bring local produce and a little curiosity to every plate, changing our menu as the seasons unfold.', image: images.food, alt: 'A bowl of freshly prepared food' },
        { id: 'menu', eyebrow: 'FROM THE KITCHEN', title: 'A taste of what we love.', intro: 'A few sample dishes to make your mouth water.', cards: [['Roasted squash', 'Herbs, toasted seeds and cultured cream.'], ['Market greens', 'Citrus dressing and crisp garden vegetables.'], ['Slow-braised mushrooms', 'Warm grains and a savory pan sauce.']] },
        { id: 'visit', eyebrow: 'COME BY', title: 'Pull up a chair.', intro: 'Join us for a relaxed meal and the pleasure of good company. Tuesday–Saturday · Dinner service', image: images.dining, alt: 'A table set for dinner' },
      ], footer: 'Seasonal food, shared generously.',
    },
    kindred: {
      brand: 'Kindred Dental', links: [['Care', '#care'], ['Our approach', '#approach'], ['Visit', '#visit']], eyebrow: 'Here for your whole family', title: 'Care that starts with <span class="a1-heading-mark a1-heading-mark--underline">listening.</span>', intro: 'From routine visits to more involved care, we take time to understand what matters to you.', image: images.care, alt: 'A bright dental treatment room', split: true,
      actions: [['Explore our care', '#care'], ['Visit the practice', '#visit']], sections: [
        { id: 'care', eyebrow: 'HOW WE CAN HELP', title: 'Support for healthier smiles.', intro: 'A sample of services a practice might offer.', cards: [['Preventive visits', 'Regular checkups and care tailored to your needs.'], ['Care for children', 'A gentle introduction to lifelong dental habits.'], ['Restorative care', 'Practical options explained clearly and thoughtfully.'], ['Cosmetic care', 'Personalized choices for a confident smile.'], ['Urgent concerns', 'Guidance when you need to know what to do next.'], ['Patient support', 'A team ready to answer your questions.']] },
        { id: 'approach', eyebrow: 'OUR APPROACH', title: 'A little more time. A lot more care.', intro: 'We explain your options, welcome your questions and make room for what helps you feel comfortable.', cards: [['Clear conversations', 'Understand each step before making a decision.'], ['Accessible spaces', 'Thoughtful details to make visits easier.'], ['Flexible appointments', 'Options designed around real life.']] },
        { id: 'visit', title: 'Let’s talk about your next visit.' },
      ], footer: 'Considerate care, at every age.',
    },
    motion: {
      brand: 'Motion Yard', links: [['Classes', '#classes'], ['Schedule', '#schedule'], ['Community', '#community']], eyebrow: 'A PLACE TO MOVE TOGETHER', title: 'Make strength <span class="a1-heading-mark">your own.</span>', intro: 'Find your pace, build confidence and show up for yourself alongside a supportive community.', image: images.movement,
      actions: [['Explore classes', '#classes'], ['View schedule', '#schedule']], sections: [
        { id: 'classes', eyebrow: 'FIND YOUR THING', title: 'Movement for every kind of day.', cards: [['Strength', 'Build a strong foundation with guided lifting.'], ['Conditioning', 'Find your rhythm in an energizing group session.'], ['Mobility', 'Make space to stretch, recover and reset.']] },
        { id: 'schedule', eyebrow: 'SAMPLE TIMETABLE', title: 'Make room for movement.', intro: 'A sample week to show how a class schedule can be presented.', cards: [['Monday · 7:00 am', 'Strength · All levels welcome'], ['Wednesday · 6:00 pm', 'Conditioning · All levels welcome'], ['Saturday · 9:00 am', 'Mobility · All levels welcome']] },
        { id: 'community', eyebrow: 'BETTER TOGETHER', title: 'However you move, you belong here.', intro: 'Progress looks different for everyone. We’re here to help you find yours.' },
      ], footer: 'A welcoming place to get moving.',
    },
    gatherworks: {
      brand: 'Gatherworks', links: [['Program', '#program'], ['Speakers', '#speakers'], ['Visit', '#visit']], eyebrow: 'A TWO-DAY CREATIVE EXCHANGE · MAY 2027', title: 'Ideas are better <span class="a1-heading-mark">in good company.</span>', intro: 'A gathering for curious people making useful things, sharing lessons and finding new collaborators.', image: images.gathering, alt: 'People attending a conference', centered: true,
      actions: [['Explore the program', '#program'], ['Meet the speakers', '#speakers']], sections: [
        { id: 'program', eyebrow: 'THE PROGRAM', title: 'Two days of learning out loud.', intro: 'A sample program of conversations, practical sessions and time to meet.', cards: [['Day one · Listen and imagine', 'Talks and conversations about the work ahead.'], ['Day two · Make and share', 'Small-group sessions built around trying things together.']] },
        { id: 'speakers', eyebrow: 'PEOPLE AND PERSPECTIVES', title: 'Meet the voices in the room.', cards: [['Alex Rivera', 'Designing for participation'], ['Nia Brooks', 'Building tools with care'], ['Samir Patel', 'Making space for experimentation']] },
        { id: 'visit', eyebrow: 'JOIN THE CONVERSATION', title: 'Come curious. Leave connected.', intro: 'This sample event is a starting point for your own gathering.' },
      ], footer: 'An exchange for people who make things.',
    },
    agency: {
      brand: 'Fieldwork Studio', links: [['Work', '#work'], ['Services', '#services'], ['About', '#about'], ['Contact', '#contact']], eyebrow: 'INDEPENDENT DESIGN PRACTICE · PORTLAND · COPENHAGEN', title: 'We give good ideas a distinct point of view.', intro: 'We partner with curious teams to shape identities, digital spaces and stories that feel unmistakably theirs.',
      actions: [['View case studies', '#work'], ['Discuss an idea', '#contact']], sections: [
        { id: 'studio', title: 'Our studio', image: images.studio, alt: 'A bright creative studio' },
        { id: 'services', eyebrow: 'WHAT WE DO', title: 'Different perspectives. Shared purpose.', cards: ['Brand strategy', 'Digital products', 'Websites', 'Campaigns'].map(name => [name, 'Thoughtful ideas made useful, memorable and ready to grow.']) },
        { id: 'work', eyebrow: 'SELECTED WORK', title: 'Work made together.', cards: [['A new perspective', 'Brand strategy and identity', images.architecture], ['Spaces for people', 'Digital experience', images.desk], ['Made for the moment', 'Identity and commerce', images.coffee]] },
        { id: 'about', eyebrow: 'HOW WE WORK', title: 'A process built in the open.', cards: ['Discover', 'Define', 'Design', 'Deliver'].map(name => [name, 'Work collaboratively, share often and build with purpose.']) },
        { id: 'contact', title: 'Have an idea? Let’s see where it goes.' },
      ], footer: 'A small studio for big questions and thoughtful work.',
    },
    folio: {
      brand: 'Avery Chen', links: [['Work', '#work'], ['About', '#about'], ['Contact', '#contact']], eyebrow: 'PRODUCT DESIGNER · VANCOUVER', title: 'Making complexity feel human.', intro: 'I collaborate with teams to make digital tools easier to understand and more enjoyable to use.',
      actions: [['View projects', '#work'], ['About me', '#about']], sections: [
        { id: 'work', eyebrow: 'SELECTED WORK', title: 'Work in the world.', cards: [['A new perspective', 'Brand strategy and identity', images.architecture], ['Spaces for people', 'Digital experience', images.desk], ['Made for the moment', 'Identity and commerce', images.coffee]] },
        { id: 'about', eyebrow: 'A LITTLE ABOUT ME', title: 'Curiosity first, pixels second.', intro: 'My practice brings research, prototyping and close collaboration into every project.', image: images.desk, alt: 'A sunlit workspace' },
        { id: 'contact', title: 'What could we make together?' },
      ], footer: 'Independent product designer.',
    },
    market: {
      brand: 'Still Earth', links: [['Shop', '#work'], ['The makers', '#about'], ['Contact', '#contact']], eyebrow: 'OBJECTS FOR LIVING', title: 'A little texture. A lot of life.', intro: 'Functional ceramics shaped in small batches, each with its own character and a purpose at your table.', image: images.vase, alt: 'Handmade ceramic vase', split: true,
      actions: [['Browse ceramics', '#work'], ['Meet the makers', '#about']], sections: [
        { id: 'work', eyebrow: 'THE COLLECTION', title: 'Find your next favorite.', cards: [['Everyday vase', '$68', images.vase], ['Stoneware cup', '$36', images.ceramics], ['The serving bowl', '$84', images.pottery]] },
        { id: 'about', eyebrow: 'OUR STUDIO', title: 'From our hands to your home.', intro: 'The makers turn clay into useful objects, finished by hand and made to be lived with.', image: images.ceramics, alt: 'Handmade ceramic pieces' },
        { id: 'contact', title: 'Bring something handmade home.' },
      ], footer: 'Ceramics shaped by hand, for the places you gather.',
    },
  }
  const e = simple[template]
  if (e) {
    const hero = heroContent(e.eyebrow, e.title, e.intro, e.actions, e.centered, e.centered || template === 'kindred')
    let heroSection
    if (e.centered) heroSection = section(0, null, [stack([hero, fig(e.image, e.alt, '16:9')], { align: 'center' })], { contentWidth: 'lg', gradient: 'accent', gradientPosition: 'top', align: 'center' })
    else if (e.split) heroSection = section(0, null, [grid([hero, fig(e.image, e.alt)], { xs: 1, md: 2 })])
    else if (e.image) heroSection = section(0, null, [hero], { height: 'hero', backgroundImage: e.image, backgroundOverlay: 'darken', backgroundOverlayStrength: 'lg', inverse: true })
    else heroSection = section(0, null, [hero])
    const body = e.sections.map((part, index) => section(index + 1, part.id, [stack([
      part.eyebrow && para(part.eyebrow, { size: 'sm', weight: 'semibold' }), heading(part.title, 'h2', 'lg', true), part.intro && para(part.intro),
      part.image && fig(part.image, part.alt), part.cards && grid(part.cards.map(([name, detail, src]) => card(name, detail, src ? [fig(src)] : []))),
      !part.cards && !part.image && node('Link', { href: 'mailto:hello@example.com' }, [], 'Get in touch'),
    ].filter(Boolean))]))
    return [header(e.brand, e.links, e.actions?.[0]), heroSection, ...body, footer(e.brand, e.footer, e.sections.some(part => part.id === 'contact') ? 'footer' : 'contact')]
  }
  if (template === 'navigation') {
    const first = documentation.items[0]
    const expanded = documentation.items.filter(item => item.children?.length).map(item => item.id)
    const desktopNavigation = node('NavigationTree', { items: documentation.items, defaultSelectedId: first.id, defaultExpandedIds: expanded, searchable: true, sortable: true, 'aria-label': 'Page navigation' })
    desktopNavigation.visibility = { xs: false, lg: true }
    const toTreeItems = items => items.map(item => ({ id: item.id, label: item.label, ...(item.icon ? { icon: item.icon } : {}), ...(item.children ? { children: toTreeItems(item.children) } : {}) }))
    const mobileNavigation = node('TreeMenu', { items: toTreeItems(documentation.items), defaultExpandedIds: [...expanded], selectedId: first.id, 'aria-label': 'Page navigation' })
    mobileNavigation.visibility = { xs: true, lg: false }
    const nav = node('GridItem', { span: { xs: 'full', lg: 1 } }, [desktopNavigation, mobileNavigation])
    const docPage = documentation.pages[first.id]
    const docSection = children => node('Section', { padding: { xs: 'xs', md: 'sm', lg: 'md' }, contentWidth: 'lg' }, [stack(children)])
    const content = node('GridItem', { span: { xs: 'full', lg: 3 } }, [
      node('PageTitle', { title: first.label, description: docPage.description, contentWidth: 'lg' }, [node('Slot', { area: 'meta', zone: true }, [node('MessageBadge', { status: 'info', subtle: true, size: 'sm' }, [], 'Documentation')])]),
      ...docPage.sections.map(part => docSection([heading(part.title), ...part.paragraphs.map(text => para(text)), part.code && node('Code', { variant: 'block', wrapping: true, copyCode: true }, [], part.code)])),
    ])
    return [header(documentation.brand, []), grid([nav, content], { xs: 1, lg: 4 }), footer(documentation.brand, 'Sample content for an A1 template.')]
  }
  if (template === 'launch') return [
    header('Relay', [['Features', '#features'], ['Pricing', '#pricing'], ['About', '#about']]),
    section(0, null, [heroContent('Made for momentum', 'Give good ideas <span class="a1-heading-mark">room to move.</span>', 'Bring projects, decisions and progress into focus, so everyone knows what comes next.', [['Explore plans', '#pricing'], ['Explore features', '#features']], true, true)], { contentWidth: 'lg', gradient: 'accent', gradientPosition: 'top', align: 'center' }),
    section(1, null, [node('Card', {}, [stack([heading('Team projects · Current cycle', 'h2', 'md'), para('November priorities'), grid([['Planned', 'Update mobile onboarding · Review access settings'], ['In progress', 'Prepare product update · Improve workspace search'], ['Shipped', 'Customer requests · Connect team tools']].map(([name, detail]) => card(name, detail)))])])]),
    featureSection(2, 'features', 'YOUR TEAM, IN SYNC', 'Less chasing updates. More making progress.', 'See what needs attention, share context and celebrate the milestones along the way.', ['Plans', 'Tasks', 'Updates', 'Requests', 'Reports', 'Connections'].map(name => [name, 'Give everyone the context to take the next step.'])),
    section(3, 'pricing', [stack([heading('A plan for every stage.', 'h2', 'lg', true), grid([['Starter', '$0'], ['Team', '$15'], ['Business', '$29']].map(([name, price]) => card(name, `${price} / member · A flexible workspace that grows with your team.`, [button('Learn more', '#contact', 'secondary')])))])], { inverse: true, surface: 'panel' }),
    contactSection(4, 'about', 'Good work starts with shared direction.'), footer('Relay', 'A shared workspace for teams moving ideas forward.'),
  ]
  if (template === 'dashboard') return [
    header('Ledgerly', [['Overview', '#overview'], ['Revenue', '#revenue'], ['Orders', '#orders']]),
    section(0, 'overview', [stack([heading('Overview', 'h1', 'xl'), para('A snapshot of your store’s recent activity.'), grid([['Revenue', '$56,740 · ↑ 9.2%'], ['Orders', '1,462 · ↑ 6.4%'], ['Conversion rate', '3.67% · ↓ 0.2%'], ['Average order value', '$38.81 · ↑ 3.1%']].map(([name, value]) => card(name, `${value} vs. last month`)), { xs: 1, sm: 2, lg: 4 })])]),
    section(1, 'revenue', [grid([card('Revenue', '$56,740 · Revenue over the last 30 days'), card('Traffic sources', '32.4k sessions · Organic search 45% · Direct 23% · Social 15% · Referral 10% · Email 7%')], { xs: 1, lg: 2 })]),
    section(2, 'orders', [stack([heading('Recent orders', 'h2', 'md'), grid([['LD-3851', 'Jordan Lee · Pending · $178.00'], ['LD-3850', 'Noor Patel · Fulfilled · $204.50'], ['LD-3849', 'Casey Brooks · Fulfilled · $319.00']].map(([name, detail]) => card(name, detail)))])]),
  ]
  if (template === 'showcase') {
    const tile = (slot, id, title, description, src, inverse) => section(slot, id, [stack([heading(title, slot === 0 ? 'h1' : 'h2', 'xl', true), para(description, { size: 'lg' }), stack([button('Explore the collection', '#collection'), button('Our approach', '#approach', 'secondary')], { direction: 'row', wrap: true, gap: 12 })], { align: 'center' })], { padding: 'md', height: 'hero', backgroundImage: src, backgroundOverlay: inverse ? 'darken' : 'lighten', backgroundOverlayStrength: 'lg', inverse })
    return [header('Forma', [['Collection', '#collection'], ['Sound', '#sound'], ['Stories', '#stories'], ['About', '#approach']]),
      tile(0, 'collection', 'Make space for more.', 'Thoughtful tools for the things you love to do.', images.laptop, true),
      tile(1, 'sound', 'Sound, beautifully simple.', 'A little more room to listen.', images.headphones, false),
      tile(2, 'stories', 'See the everyday differently.', 'Make every moment worth keeping.', images.camera, true),
      grid([tile(3, null, 'Time well spent.', 'The details that make a day yours.', images.watch, false), tile(4, 'approach', 'Designed for real life.', 'Considered design for every day.', images.studio, true)], { xs: 1, md: 2 }), footer('Forma', 'Thoughtful design for everyday life.')]
  }
  if (template === 'dayline') return [
    header('Dayline', [['Agent conversation', '#conversation'], ['How it works', '#how'], ['Your call', '#trust']], ['Start a conversation', '#conversation']),
    section(0, 'conversation', [stack([heroContent('A calmer way to get things done', 'What can we make easier today?', 'Meet Dayline, a place to think through the details and decide what happens next.', [], true, true), node('Card', {}, [stack([heading('Dayline agent', 'h2', 'sm'), para('Interactive demo: replies are examples. No messages are sent or saved.'), card('Dayline agent', 'Hello! Tell me what you’re working on. We can turn it into a clear next step together.'), node('TextareaField', { label: 'Message', disabled: true }), para('The chat is a static example in this page definition.')])])])], { contentWidth: 'md', gradient: 'accent', gradientPosition: 'top' }),
    featureSection(1, 'how', 'A LITTLE HELP, RIGHT WHERE YOU ARE', 'Start with a conversation.', 'Bring a question, a half-formed idea or a task you’ve been putting off.', [['Share what’s on your mind', 'Describe the situation in your own words.'], ['Explore a next step', 'See a useful starting point and make it your own.'], ['Keep the decision yours', 'Review the details before anything moves forward.']]),
    section(2, 'trust', [stack([heading('Good ideas deserve a human in the loop.', 'h2', 'lg', true), para('A thoughtful assistant can help organize the work. You stay in charge of what happens next.'), button('Start a conversation', '#conversation')], { align: 'center' })], { contentWidth: 'lg', align: 'center' }), footer('Dayline', 'Sample content for an A1 template.'),
  ]
  return null
}
