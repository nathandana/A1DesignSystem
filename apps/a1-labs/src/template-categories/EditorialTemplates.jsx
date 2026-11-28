import { React, ChoiceGroup, Toolbar, ToolbarGroup, Switch, useState, useEffect, useRef, SideNav, SideNavItem, BottomSheet, IconButton, PageNav, Inset, Accordion, Card, Blockquote, Code, Grid, GridItem, Heading, Link, Paragraph, Section, Stack, Shell, Intro, Region, Photo, ResourceCards, Summary } from './templateKit.jsx'

export const defaultLayout = 'single-column-article'
const chapters = [
  ['before-you-go', 'Before you go'], ['pack-for-the-day', 'Pack for the day'],
  ['on-the-trail', 'On the trail'], ['make-time-to-notice', 'Make time to notice'],
  ['leave-no-trace', 'Leave no trace'], ['after-your-walk', 'After your walk'],
]
const articleSections = [
  [
    'Choose a route that suits the least experienced person in your group. Look at the distance, elevation and surface, then check the forecast before leaving. Let someone know where you are going and when you expect to return.',
    'A short route with several places to stop often offers more freedom than a longer walk with a fixed finish time. Look for a loop near public transport, a path beside a visitor center or a route with an obvious halfway point. Leave room in the plan for a slow start and an unhurried lunch.',
    'Check practical details before the day: whether gates are locked in the evening, where the restrooms are and whether the café opens on weekdays. If someone needs step-free access, ask about the whole journey from the bus stop or parking space to the path, including any narrow gates or steep ramps.',
  ],
  [
    'Start with what you already own. Comfortable shoes with a reliable grip, a refillable bottle and a light waterproof layer cover many short, local walks. Pack a snack even if you expect to be home for lunch; a change of plans feels easier when nobody is hungry.',
    'Keep frequently used items near the top of your bag. A hat, sunscreen and an extra layer are useful even on a mild morning, particularly on exposed paths. Share common items across the group instead of asking every person to carry a full set.',
    'Download or print the route before leaving. A charged phone can help with navigation, but reception is not guaranteed. Note the route name, the return point and a nearby landmark so everyone knows where the walk begins and ends.',
  ],
  [
    'Walk at a pace that leaves room for conversation. Pause at junctions to keep the group together, drink before you feel thirsty and take a break somewhere you can enjoy the view. Turning back early is always an option.',
    'Agree on a few simple habits at the start. The first person to reach a junction waits for the others; anyone can ask for a pause; and a change of route is a group decision. These small agreements make it easier for someone to speak up before they become uncomfortable.',
    'Treat the published walking time as a guide rather than a target. A route that takes an hour at a steady pace may fill a whole morning with children, photographs and rest stops. The point is to enjoy the place together, not to finish on schedule.',
  ],
  [
    'Choose one stretch of the walk to put your phone away. Listen for the difference between wind in the canopy and water moving over stones. Look for a repeated shape: the curve of a leaf, the pattern of bark or the line of a hillside.',
    'If you take photographs, try making one wide image and one close view of the same place. The first records where you were; the second records what held your attention. You do not need to identify every plant or bird to enjoy noticing it.',
    'A small notebook gives those observations somewhere to go. Write down a sound, a color and a moment you would like to remember. Leave space for someone else in the group to add their own detail; different people often notice entirely different parts of the same walk.',
  ],
  [
    'Stay on marked paths to protect new growth and leave gates as you find them. Carry home everything you brought, including food scraps. Quiet moments are often the best way to notice wildlife without disturbing it.',
    'Give other visitors room to pass, particularly on narrow paths. Keep dogs close and follow local signs around grazing animals and nesting areas. If a route is closed, choose the signed alternative rather than stepping around a barrier.',
    'Leave interesting stones, flowers and fallen branches where they are. A photograph or a sketch can hold the memory without changing the place for the next visitor. At your last stop, take a quick look around for bottle caps, wrappers and anything that may have slipped from a pocket.',
  ],
  [
    'Give the day a gentle ending. Check that everyone has a way home, return any borrowed equipment and let your contact know you are back. A few minutes at a café or on a bench can be a welcome transition before the journey home.',
    'Write down what worked while it is still fresh: a useful bus connection, a quiet place for lunch or a stretch of path that was harder than expected. Those notes make the next visit easier and are more helpful to friends than a star rating alone.',
    'Choose one small idea to carry into the week. It might be a lunchtime loop, a regular walk with a neighbor or ten minutes outside before breakfast. A memorable day does not need to remain a rare occasion; sometimes it begins a habit.',
  ],
]

function Article({ media = false }) {
  return <Stack as="article" gap="lg">
    <Paragraph size="sm" color="muted">By Maya Chen · Nov. 12, 2026 · 8-minute read</Paragraph>
    <Paragraph>A good day outdoors starts with a little preparation and enough room to change your plans. You do not need specialist equipment or a long journey to find somewhere worth exploring.</Paragraph>
    <Paragraph>This guide follows a simple local walk from the first conversation about where to go to the notes you make afterward. Use the parts that help your group, adapt the rest and leave enough space for the unexpected.</Paragraph>
    {chapters.map(([id, title], index) => <Region key={id} id={id} title={title}>
      {articleSections[index].map(paragraph => <Paragraph key={paragraph}>{paragraph}</Paragraph>)}
      {index === 0 && <Photo caption="A clear view of the valley rewards an unhurried start." />}
      {index === 1 && <Heading as="h3" size="sm">A final check at the door</Heading>}
      {index === 1 && <Paragraph>Route, water, layers, keys and a return plan: check the essentials together before setting off. Give everyone a chance to mention anything they need.</Paragraph>}
      {index === 2 && <Blockquote cite="Northstar volunteer walking guide">The best route is the one everyone in the group can enjoy.</Blockquote>}
      {index === 3 && media && <Photo forest caption="Look closely: a small patch of forest holds a surprising amount of detail." />}
      {index === 4 && media && <Blockquote cite="From a visitor’s field notebook">We had planned to see three viewpoints. We stayed at one, and noticed more.</Blockquote>}
      {index === 5 && media && <Photo caption="A familiar landscape offers another reason to return." />}
    </Region>)}
  </Stack>
}
function Related() {
  return <Stack as="aside" gap="lg">
    <Card><Region title="Plan your visit"><Summary items={[["Trail length", '4.2 miles'], ['Typical time', '2–3 hours'], ['Terrain', 'Gravel paths and gentle hills'], ['Start point', 'East visitor center'], ['Nearest bus', 'Route 12 · Park Lane']]} /><Paragraph>The loop follows the river before climbing gently toward the woodland. For a shorter visit, turn back at the bird hide for a mostly level, 1.5-mile return walk.</Paragraph><Link href="#before-you-go">Read the preparation checklist</Link></Region></Card>
    <Card><Region title="Access and facilities"><Paragraph>The riverside section has a firm surface, benches and step-free access from the east entrance. The woodland stretch includes uneven ground and two short slopes.</Paragraph><Paragraph>Accessible restrooms, a water refill station and a small café are beside the visitor center. Ask the welcome team about current path conditions when you arrive.</Paragraph><Summary items={[["Visitor center", 'Daily, 9 a.m.–5 p.m.'], ['Café', 'Tuesday–Sunday, 10 a.m.–4 p.m.'], ['Quietest times', 'Weekday mornings']]} /></Region></Card>
    <Card><Region title="Go with a guide"><Paragraph>Volunteer-led walks leave from reception on Saturday mornings. Groups keep a relaxed pace, with time to ask questions and stop at the bird hide.</Paragraph><Paragraph>Bring your own lunch and arrive 15 minutes before departure. Tell the team about access requirements when you book so they can suggest the most comfortable route.</Paragraph><Link href="#on-the-trail">What to expect on the walk</Link></Region></Card>
    <Card><Region title="Keep exploring"><Paragraph>Build on your visit with a closer look at the forest, a shared field notebook or a shorter route for another day.</Paragraph><Link href="#make-time-to-notice">Ideas for noticing more</Link><Link href="#after-your-walk">Make your next visit easier</Link></Region></Card>
  </Stack>
}
function Documentation() {
  const root = useRef(null)
  const [navigationOpen, setNavigationOpen] = useState(false)
  const [small, setSmall] = useState(false)
  const [overlay, setOverlay] = useState(false)
  const [sheet, setSheet] = useState(0)
  const [alignment, setAlignment] = useState('left')
  const [readingWidth, setReadingWidth] = useState('full')
  const [showExamples, setShowExamples] = useState(true)
  const [showResponse, setShowResponse] = useState(true)
  // Read the preview's own viewport, not the surrounding Labs window.
  useEffect(() => {
    const view = root.current.ownerDocument.defaultView
    const tokens = view.getComputedStyle(root.current.ownerDocument.documentElement)
    const smallQuery = view.matchMedia(`(max-width: ${tokens.getPropertyValue('--breakpoint-sm-max').trim()})`)
    const overlayQuery = view.matchMedia(`(max-width: ${tokens.getPropertyValue('--breakpoint-md-max').trim()})`)
    const update = () => { setSmall(smallQuery.matches); setOverlay(overlayQuery.matches); if (!overlayQuery.matches) setNavigationOpen(false) }
    update()
    smallQuery.addEventListener('change', update)
    overlayQuery.addEventListener('change', update)
    return () => { smallQuery.removeEventListener('change', update); overlayQuery.removeEventListener('change', update) }
  }, [])
  const closeNavigation = () => {
    setNavigationOpen(false)
    root.current.querySelector('[data-documentation-nav-trigger]')?.focus()
  }
  const sections = [['installation', 'Installation', 'download'], ['authentication', 'Authentication', 'key'], ['first-request', 'Your first request', 'code'], ['filtering', 'Filtering places', 'filter_list'], ['pagination', 'Pagination', 'last_page'], ['errors', 'Handling errors', 'error_outline'], ['production', 'Before you launch', 'checklist']]
  const tools = <Inset space={16}><Region title="Document settings">
    <Toolbar label="Text alignment"><ToolbarGroup aria-label="Text alignment" value={alignment} onChange={setAlignment} options={[
      { value: 'left', label: 'Left', icon: 'format_align_left' },
      { value: 'center', label: 'Center', icon: 'format_align_center' },
      { value: 'right', label: 'Right', icon: 'format_align_right' },
    ]} /></Toolbar>
    <ChoiceGroup label="Reading width" name="document-reading-width" columns={2} size="compact" hideIndicator value={readingWidth} onChange={setReadingWidth} options={[
      { value: 'sm', label: 'Narrow', icon: 'width_normal' },
      { value: 'md', label: 'Comfortable', icon: 'width_wide' },
      { value: 'full', label: 'Full width', icon: 'open_in_full' },
    ]} />
    <Switch label="Show code examples" checked={showExamples} onChange={setShowExamples} />
    <Switch label="Show response example" checked={showResponse} onChange={setShowResponse} />
  </Region></Inset>
  return <div ref={root} onKeyDown={event => { if (event.key === 'Escape' && navigationOpen) { event.stopPropagation(); closeNavigation() } }}>
    <Shell brand="Northstar Docs" viewportHeight stickyHeader className="a1-template-documentation"
      sidebar={<SideNav aria-label="Documentation navigation" collapseButtonPlacement="none" open={navigationOpen} onClose={closeNavigation} header={<Heading as="h2" size="sm">Developer guide</Heading>}>
        {sections.map(([id, title, icon]) => <SideNavItem key={id} label={title} icon={icon} href={`#${id}`} onClick={() => setNavigationOpen(false)} />)}
      </SideNav>}
      aside={small ? undefined : <div className="a1-template-documentation__index">{tools}</div>}
    >
      <Section padding={{ xs: 'sm', md: 'md' }} gap="lg" contentWidth={readingWidth === 'full' ? undefined : readingWidth}>
        <Stack gap="sm">
          <Stack direction="row" align="center" gap="sm">
            {overlay && <IconButton data-documentation-nav-trigger icon="view_sidebar" label="Open documentation navigation" aria-expanded={navigationOpen} onClick={() => setNavigationOpen(true)} />}
            <Heading as="h1" size="xl" align={alignment}>Get started with places</Heading>
          </Stack>
          <Paragraph align={alignment}>Add nearby trails and visitor centers to your service.</Paragraph>
        </Stack>
        <Region headingAlign={alignment} title="Install the client" id="installation">
          <Paragraph align={alignment}>This fictional client illustrates a typical places API integration. It returns consistent records for trails, gardens and visitor centers, with cursor-based pagination for larger collections.</Paragraph>
          <Paragraph align={alignment}>Add the package to your server application, then create a client near the code that loads your page data. Keep the client configuration in one place so timeouts and credentials are consistent across requests.</Paragraph>
          {showExamples && <Code variant="block" copyCode>{'npm install @example/northstar-client'}</Code>}
          <Paragraph align={alignment}>The examples below are illustrative and do not call a live service. Replace the package and response model with those of your connected provider.</Paragraph>
        </Region>
        <Region headingAlign={alignment} title="Authenticate your requests" id="authentication">
          <Paragraph align={alignment}>Keep your API key on the server and read it from an environment variable. Never include a private key in browser code, a public repository or a downloadable page bundle.</Paragraph>
          {showExamples && <Code variant="block" copyCode>{'const northstar = new NorthstarClient({\n  apiKey: process.env.NORTHSTAR_API_KEY,\n  timeout: 5000,\n});'}</Code>}
          <Paragraph align={alignment}>Use separate keys for development and production. If a key is exposed, revoke it and replace it in your deployment configuration before making further requests.</Paragraph>
        </Region>
        <Region headingAlign={alignment} title="Make your first request" id="first-request">
          <Paragraph align={alignment}>Start with a small collection so you can inspect the response before building your result cards. Each place includes an identifier, a display name, a category and a summary suitable for a search result.</Paragraph>
          {showExamples && <Code variant="block" copyCode>{'const places = await northstar.places.list({\n  category: "trail",\n  limit: 10,\n});\n\nconsole.log(places.items);'}</Code>}
          {showExamples && showResponse && <Heading align={alignment} as="h3" size="sm">Read the response</Heading>}
          {showExamples && showResponse && <Code variant="block" copyCode>{'{\n  "items": [{\n    "id": "riverside-loop",\n    "name": "Riverside Loop",\n    "category": "trail",\n    "summary": "A gentle riverside walk with a bird hide.",\n    "stepFree": true\n  }],\n  "nextCursor": "page_2"\n}'}</Code>}
          <Paragraph align={alignment}>Treat optional fields as optional in your interface. A place without a photograph still needs a readable result, and a missing access description should not be presented as confirmation that a route is accessible.</Paragraph>
        </Region>
        <Region headingAlign={alignment} title="Filter places" id="filtering">
          <Paragraph align={alignment}>Combine a search phrase with structured criteria. Send only the filters a visitor has selected; leaving a value out searches the full collection rather than an empty category.</Paragraph>
          {showExamples && <Code variant="block" copyCode>{'const places = await northstar.places.list({\n  query: "river",\n  category: "trail",\n  district: "east",\n  stepFree: true,\n  limit: 10,\n});'}</Code>}
          <Paragraph align={alignment}>Show active filters above the results and offer a clear way to remove them. When no places match, keep the search controls available and explain how to broaden the search.</Paragraph>
        </Region>
        <Region headingAlign={alignment} title="Load another page" id="pagination">
          <Paragraph align={alignment}>The response includes nextCursor when another page is available. Pass that value unchanged in the next request, together with the original search and filters.</Paragraph>
          {showExamples && <Code variant="block" copyCode>{'const nextPage = await northstar.places.list({\n  category: "trail",\n  limit: 10,\n  cursor: places.nextCursor,\n});'}</Code>}
          <Paragraph align={alignment}>Reset the cursor whenever a visitor changes the query, sort order or filters. Keep existing results visible while loading the next page, and announce when additional results arrive.</Paragraph>
          <Paragraph align={alignment}>A missing cursor marks the end of the collection. Remove the Load more action at that point rather than allowing a request that repeats the final page.</Paragraph>
        </Region>
        <Region headingAlign={alignment} title="Handle errors" id="errors">
          <Paragraph align={alignment}>Separate an empty result from a failed request. An empty result is a successful response with no matching places; a failure means the service could not complete the search.</Paragraph>
          <Summary items={[["401 · Unauthorized", 'Check the server key and its permissions.'], ['404 · Not found', 'The place may have been removed; offer a return to results.'], ['429 · Too many requests', 'Wait for the Retry-After interval before trying again.'], ['503 · Unavailable', 'Keep the visitor’s search and offer a retry.']]} />
          <Paragraph align={alignment}>Log a request ID with each failure so support can investigate. Keep credentials and personal information out of logs, and show visitors a useful next action rather than the raw server response.</Paragraph>
          <Blockquote>Keep the visitor’s query and filters when a request fails. Retrying should not require starting the search again.</Blockquote>
        </Region>
        <Region headingAlign={alignment} title="Before you launch" id="production">
          <Paragraph align={alignment}>Try searches with no results, long place names, missing images and a slow connection. Confirm that keyboard users can reach filters, open a result and return to their previous position.</Paragraph>
          <Heading align={alignment} as="h3" size="sm">Keep information current</Heading>
          <Paragraph align={alignment}>Cache stable place descriptions separately from time-sensitive notices. Display when access or closure information was last checked, and give visitors a route to the provider’s latest update.</Paragraph>
          <Heading align={alignment} as="h3" size="sm">Plan for interruptions</Heading>
          <Paragraph align={alignment}>Set a request timeout and a bounded retry policy. If the service is unavailable, preserve the page shell and explain which information could not be loaded. A useful failure state should still help someone decide what to do next.</Paragraph>
        </Region>
      </Section>
      {small && <BottomSheet title="Document settings" detents={[0.55, 0.95]} detent={sheet} onDetentChange={setSheet}>{tools}</BottomSheet>}
    </Shell>
  </div>
}
function FAQ() {
  return <Stack gap="lg"><Intro title="Questions before your visit">Practical information to help you plan a comfortable day outdoors.</Intro>{[
    ['Planning your visit', [
      ['Do I need to book?', 'Trails are free to visit without a reservation. Book guided walks and equipment loans in advance so we can reserve a place for you. For a self-guided visit, check the opening times and any route notices before traveling.'],
      ['How much time should I allow?', 'Allow two to three hours for the full Riverside Loop, including a break at the bird hide. The shorter riverside return takes about an hour at a relaxed pace. Leave extra time if you plan to visit the café or explore with children.'],
      ['Can I bring my dog?', 'Dogs are welcome on marked routes. Keep them on a short lead near livestock, give other visitors space and take waste home. Follow temporary signs around nesting areas, where access may change during the season.'],
      ['What should I bring?', 'Comfortable footwear, drinking water, a snack and a layer for changing weather are a good start. Download the route before leaving and bring any medication or support equipment you normally use. You can refill water at the visitor center.'],
    ]],
    ['Getting here', [
      ['Can I arrive by public transport?', 'The number 12 bus stops on Park Lane, a short walk from the east entrance. The path from the stop to the visitor center is step-free. Check the operator’s return timetable before setting out, particularly on Sundays.'],
      ['Where can I park?', 'Use the east entrance car park beside the visitor center. Accessible spaces are closest to reception, with a level route to the main path. The overflow area has a gravel surface and may be closed after heavy rain.'],
      ['Where do guided groups meet?', 'Meet at visitor center reception 15 minutes before the time in your confirmation. Your guide will check everyone in and explain the route before departure. If you are delayed, contact the visitor team using the details in your booking email.'],
    ]],
    ['Access and facilities', [
      ['Are there step-free routes?', 'The Riverside Loop’s shorter riverside section has a firm, level surface, accessible parking and regular benches. The full woodland loop includes uneven ground and slopes. Ask the welcome team about current conditions so you can choose the route that suits you.'],
      ['Where are the restrooms?', 'Restrooms, including an accessible restroom, are beside the visitor center and open during center hours. There are no facilities on the woodland section. Plan a stop before leaving reception if you are joining a guided group.'],
      ['Where can I refill water?', 'Refill stations are available at the visitor center and the east entrance. Bring a bottle for longer walks. During freezing weather an outdoor tap may be switched off; reception can help you find an alternative.'],
      ['Can I borrow equipment?', 'A small number of binoculars, walking poles and field guides are available from reception. Reserve ahead for a group or ask on arrival for individual loans. Return borrowed items before the visitor center closes.'],
    ]],
    ['Groups and families', [
      ['Can I arrange a community group visit?', 'Yes. Use the group-visit request form with your preferred date, group size and access requirements. We will reply within two working days to confirm guide availability and a meeting point. A request is not a confirmed booking until you receive that reply.'],
      ['Are children welcome on guided walks?', 'Children are welcome with an accompanying adult. Tell us their ages when booking so the guide can adapt the pace and activities. The short riverside route has several good places to pause, look for birds and share a snack.'],
      ['Is there somewhere to eat a packed lunch?', 'Picnic tables are beside the east meadow and near the bird hide. Seating is shared and cannot be reserved for informal visits. Bring a bag for your waste and avoid feeding wildlife, even when animals approach the tables.'],
    ]],
    ['Changes and cancellations', [
      ['What happens in bad weather?', 'Guided walks may be postponed in high winds, thunderstorms or conditions that make paths difficult to use. We will contact you using the email in your booking. Check for a message before traveling, and use the visitor center as your first stop if conditions change on the day.'],
      ['How do I change my booking?', 'Reply to your confirmation email with your reference number and the change you need. Include an alternative date if possible. We will confirm the updated arrangements by email; your original booking remains in place until that reply.'],
      ['What if someone in my group can no longer attend?', 'Let the visitor team know as soon as you can, especially if the group needs fewer equipment loans or a different guide arrangement. Small changes in numbers are usually straightforward. For a larger change, we may suggest a different time or route.'],
      ['Can I visit if the guided walk is canceled?', 'A canceled guided activity does not always mean the whole site is closed. Check the notice in your cancellation email and the entrance signs for current access information. If conditions are unsafe, choose another day rather than attempting the planned route alone.'],
    ]],
  ].map(([topic, questions]) => <Region key={topic} title={topic}><Stack gap={0}>{questions.map(([question, answer]) => <Accordion key={question} label={question} divider><Paragraph>{answer}</Paragraph></Accordion>)}</Stack></Region>)}</Stack>
}
export function EditorialTemplates({ layout = defaultLayout }) {
  if (layout === 'documentation-page') return <Documentation />
  const narrow = layout === 'single-column-article' || layout === 'faq-page'
  return <Shell brand="Northstar Journal"><Section padding={{ xs: 'sm', md: 'md' }} contentWidth={narrow ? 'xs' : 'xl'} gap="lg">
    {layout === 'faq-page' ? <FAQ /> : <>
      <Intro title="A little preparation. A better day outside.">A practical guide to exploring local trails at your own pace.</Intro>
      {layout === 'single-column-article' && <Article />}
      {layout === 'article-with-side-column' && <Grid columns={{ xs: 1, md: 12 }} gap="xxl" alignItems="start"><GridItem span={{ xs: 1, md: 8 }}><Article /></GridItem><GridItem span={{ xs: 1, md: 4 }}><Related /></GridItem></Grid>}
      {layout === 'article-with-table-of-contents' && <Grid columns={{ xs: 1, lg: 12 }} gap="lg" alignItems="start"><GridItem span={{ xs: 1, lg: 9 }}><Article /></GridItem><GridItem span={{ xs: 1, lg: 3 }} className="a1-template-sticky"><PageNav sections={chapters.map(([id, label]) => ({ id, label }))} /></GridItem></Grid>}
      {layout === 'rich-media-article' && <><Photo caption="Start with the wider view, then make time for the details." /><Section padding="none" contentWidth="sm"><Article media /></Section><Region title="Continue exploring"><ResourceCards /></Region></>}
    </>}
  </Section></Shell>
}
