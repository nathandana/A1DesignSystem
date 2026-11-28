// Documentation content uses the repository's current A1 React setup and APIs.
export const documentation = {
  brand: 'A1 developer docs',
  items: [
    { id: 'docs-overview', label: 'Overview', icon: 'home', pinned: true },
    { id: 'docs-start', label: 'Getting started', icon: 'rocket_launch', category: true, children: [
      { id: 'docs-install', label: 'Installation' }, { id: 'docs-first', label: 'Your first page' }, { id: 'docs-themes', label: 'Themes and tokens' },
    ] },
    { id: 'docs-build', label: 'Build interfaces', icon: 'widgets', category: true, children: [
      { id: 'docs-layout', label: 'Page layouts' }, { id: 'docs-navigation', label: 'Navigation trees' }, { id: 'docs-accessibility', label: 'Accessibility' },
    ] },
    { id: 'docs-reference', label: 'Reference', icon: 'menu_book', category: true, children: [
      { id: 'docs-components', label: 'Components and patterns' }, { id: 'docs-release', label: 'Before you ship' },
    ] },
  ],
  pages: {
    'docs-overview': {
      description: 'Build consistent, accessible React interfaces with A1 components, patterns and design tokens.',
      sections: [
        { title: 'Start with the foundation', paragraphs: ['A1 gives product teams a shared set of components and semantic tokens. Set up the package and styles once, then compose pages from the same building blocks.', 'Use the navigation to follow the setup guide, explore page layouts and review accessibility before release.'] },
        { title: 'Install the React package', paragraphs: ['Run this command in your application directory. The package requires React 18 or later.'], code: 'npm install @gtivr4/a1-design-system-react' },
        { title: 'What to read next', paragraphs: ['Installation covers CSS imports and build configuration. Your first page puts a Section, Heading and Button together. Themes and tokens explains how the visual foundation is applied.'] },
      ],
    },
    'docs-start': {
      description: 'Prepare your application, load the shared styles and build a first page.',
      sections: [
        { title: 'Before you begin', paragraphs: ['Use React 18 or later and a bundler that can transform JSX in the A1 package. Install the dependency in your application, not in a separate design-system checkout.'] },
        { title: 'Follow the setup path', paragraphs: ['Install the package and required CSS, then verify your bundler expands custom media queries. Once the foundation is ready, create a small page with real A1 components.'] },
      ],
    },
    'docs-install': {
      description: 'Install the package, load its styles and configure responsive CSS.',
      sections: [
        { title: 'Install the package', paragraphs: ['Run this command from the consuming React application. Commit the lockfile alongside your changes.'], code: 'npm install @gtivr4/a1-design-system-react' },
        { title: 'Import the foundation styles', paragraphs: ['Import tokens first, then theme definitions and color-scheme styles once at your application entry point. Components load their own CSS.'], code: 'import "@gtivr4/a1-design-system-react/tokens.css";\nimport "@gtivr4/a1-design-system-react/themes.css";\nimport "@gtivr4/a1-design-system-react/color-scheme.css";' },
        { title: 'Configure the build', paragraphs: ['The package ships JSX source and uses custom media queries. Your bundler must transform its JSX and expand custom media; Vite handles JSX, while Next.js needs the package in transpilePackages.'], code: 'npm install -D postcss-custom-media @csstools/postcss-global-data' },
      ],
    },
    'docs-first': {
      description: 'Compose a small page from A1 components and semantic props.',
      sections: [
        { title: 'Create a page', paragraphs: ['Use Section for the page surface and spacing, then place the content inside a Stack. Choose heading levels for the document structure.'], code: 'import { Button, Heading, Paragraph, Section, Stack } from "@gtivr4/a1-design-system-react";\n\nexport function WelcomePage() {\n  return (\n    <Section padding="md" contentWidth="lg">\n      <Stack gap={24} align="start">\n        <Heading as="h1">Welcome to your workspace</Heading>\n        <Paragraph>Everything your team needs to get started.</Paragraph>\n        <Button>Continue</Button>\n      </Stack>\n    </Section>\n  );\n}' },
        { title: 'Check the result', paragraphs: ['View the page at narrow and wide widths. Navigate with a keyboard, confirm the heading order and check the active theme before adding more content.'] },
      ],
    },
    'docs-themes': {
      description: 'Use semantic tokens and theme classes instead of hardcoded colors.',
      sections: [
        { title: 'Start with component props', paragraphs: ['A1 components resolve their colors, type and spacing from tokens. Prefer props such as surface, size and gap before adding local styles.'] },
        { title: 'Apply a theme', paragraphs: ['Theme classes activate a theme; the color-scheme stylesheet supplies light, dark and inverse behavior. Apply the theme class to the document root.'], code: 'document.documentElement.classList.add("a1-theme-accessible");' },
        { title: 'Review contrast', paragraphs: ['Test content in each supported theme and color mode. Inverse surfaces need the matching inverse text and component colors.'] },
      ],
    },
    'docs-build': {
      description: 'Compose the structure and behavior of a page with existing A1 patterns.',
      sections: [
        { title: 'Start with structure', paragraphs: ['Use PageLayout for the page shell, Section for content regions and Grid or Stack to organize content within them.'] },
        { title: 'Choose a pattern', paragraphs: ['Patterns combine components into common workflows. Inspect their APIs and use their built-in keyboard and responsive behavior before creating a custom interaction.'] },
      ],
    },
    'docs-layout': {
      description: 'Arrange the page shell, content regions and responsive layouts.',
      sections: [
        { title: 'Use PageLayout for the shell', paragraphs: ['PageLayout separates the header, sidebar, main content and optional aside into recognizable regions. Place Section directly in the main content area.'], code: 'import { Heading, PageLayout, Section, TopHeader } from "@gtivr4/a1-design-system-react";\n\n<PageLayout header={<TopHeader role="presentation" logoText="Example" />}>\n  <Section padding={{ xs: "xs", md: "md" }} contentWidth="lg">\n    <Heading as="h1">Page title</Heading>\n  </Section>\n</PageLayout>' },
        { title: 'Respond to available space', paragraphs: ['Responsive props use A1 breakpoints and cascade upward. Keep sections full width, then use contentWidth, Stack and Grid to control their contents.'] },
      ],
    },
    'docs-navigation': {
      description: 'Organize a hierarchy with the NavigationTree pattern.',
      sections: [
        { title: 'Provide structured items', paragraphs: ['Give each item a stable ID and label. Nest children to represent the hierarchy; use selectedId and onSelect when the host owns the active page.'], code: 'const items = [\n  { id: "overview", label: "Overview" },\n  { id: "guides", label: "Guides", children: [\n    { id: "setup", label: "Setup" },\n  ] },\n];\n\n<NavigationTree\n  aria-label="Documentation"\n  items={items}\n  selectedId={selectedId}\n  onSelect={setSelectedId}\n/>' },
        { title: 'Support smaller screens', paragraphs: ['NavigationTree uses a persistent sidebar on desktop and an overlay on smaller screens. Provide a visible trigger, pass open and onClose, and return focus to the trigger when the overlay closes.'] },
      ],
    },
    'docs-accessibility': {
      description: 'Build keyboard, screen-reader and visual access into the work from the start.',
      sections: [
        { title: 'Use native semantics', paragraphs: ['Use real buttons for actions and links for navigation. Name controls clearly, keep a logical heading order and let A1 components supply their built-in roles and states.'] },
        { title: 'Verify the experience', paragraphs: ['Use the keyboard to reach and operate every control. Check focus visibility, contrast in supported themes, responsive layouts, reduced motion and meaningful alternatives for informative images.'] },
      ],
    },
    'docs-reference': {
      description: 'Find component contracts and review the page before release.',
      sections: [
        { title: 'Components and patterns', paragraphs: ['Component APIs define available props, states and semantics. Patterns document how components work together and which parts are intended to be configured.'] },
        { title: 'Review the whole page', paragraphs: ['An interface can pass individual checks and still need review as a composition. Test the actual content, interaction flow and layout at the intended breakpoints.'] },
      ],
    },
    'docs-components': {
      description: 'Choose the right A1 building block for the job.',
      sections: [
        { title: 'Components', paragraphs: ['Start with a component when you need a control, layout primitive or content element. Read its props and accessibility behavior before adding local styling.'] },
        { title: 'Patterns', paragraphs: ['Use a pattern when an established composition fits the task. NavigationTree, for example, combines a SideNav, optional search and sorting, and a TreeMenu.'] },
      ],
    },
    'docs-release': {
      description: 'Check the page before sharing it with users.',
      sections: [
        { title: 'Review the implementation', paragraphs: ['Confirm that component props and tokens match the intended design, content is accurate, and interactive states have meaningful feedback.'] },
        { title: 'Test and document', paragraphs: ['Run relevant automated checks, test with keyboard and touch, and review the page across supported breakpoints and themes. Record any known limitations for the next person.'] },
      ],
    },
  },
}
export const navigationItem = (items, id) => {
  for (const item of items) {
    if (item.id === id) return item
    const child = navigationItem(item.children ?? [], id)
    if (child) return child
  }
  return null
}
