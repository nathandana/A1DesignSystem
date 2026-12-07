export const BLOG_POSTS = [
  {
    id: 'decision-hierarchy',
    slug: 'design-systems-should-eliminate-decisions',
    aliases: ['design-systems-should-eliminate-decisions-short'],
    shareMetadata: true,
    title: 'Which decisions should a design system make?',
    kicker: 'Design systems / Artificial intelligence',
    date: 'Dec. 5, 2026',
    image: '/blog/decision-hierarchy-thumbnail.webp',
    imageAlt: '',
    description: 'A mature design system carries decisions from one project to the next. Products become more consistent, and the choices that reach people and AI agents are the ones that still need judgment.',
    keywords: ['decision ownership', 'design systems', 'artificial intelligence', 'agents'],
    sections: [],
  },
  {
  "id": "release-036-design-with-agents",
  "slug": "a1-036-design-with-agents",
  "title": "A1 0.36.0 connects agents to working interfaces",
  "kicker": "Release newsletter",
  "date": "Nov. 1, 2026",
  "version": "0.36.0",
  "image": "/blog/design-with-a1.png",
  "imageAlt": "The Design with A1 guide with React installation and a copyable agent prompt.",
  "description": "React setup, shared JSON validation, temporary previews and a maintained design guide bring agents closer to usable A1 interfaces.",
  "keywords": [
    "release",
    "0.36.0",
    "agents",
    "MCP",
    "React",
    "JSON",
    "validation",
    "preview",
    "design.md"
  ],
  "subtitle": "Build with React, or bring validated JSON directly into A1.",
  "sections": [
    {
      "title": "Give the agent the system",
      "body": [
        "Design with A1 brings React installation, agent setup and copyable prompts into one guide. Codex, Claude Code, Cursor and Gemini CLI can use A1’s MCP server to retrieve the specific contracts they need.",
        "The downloadable design.md pairs current A1 tokens with guidance on hierarchy, layout, components and accessibility. It is generated from the system sources and available through MCP, so agents share the same design context."
      ]
    },
    {
      "title": "From JSON to a working preview",
      "body": [
        "Agents can generate an A1 page or project, validate its structure and component props, repair precise errors and request a temporary preview. Preview links expire after 30 days.",
        "Signed-in users can import a preview as a new project. Generated content stays isolated from the account interface, and imports recheck validity and preserve internal page links. Contract validation supports the workflow; layout and accessibility still need review."
      ]
    },
    {
      "title": "Control the presentation of controls",
      "body": [
        "The configurator presentation editor generates controls from the component’s property contract. Adjust labels, help, grouping, ordering and supported control presentations, then save or reload versioned JSON overrides.",
        "The presentation layer cannot redefine the component’s allowed values or types. Changes and unsupported properties are reported explicitly."
      ]
    },
    {
      "title": "A clearer start on every screen",
      "body": [
        "Home now highlights patterns alongside the system’s other tools. Project overviews initially use List view at xs and sm; larger screens keep Canvas as the default. Resizing the browser does not change your chosen view.",
        "React 0.34.1 includes the npm setup guidance and page-title placement rule. MCP 0.4.0 adds validation, previews and the expanded agent documentation."
      ]
    }
  ]
},
  {
    id: 'release-035-project-canvas-and-patterns',
    slug: 'a1-035-project-canvas-and-patterns',
    title: 'A1 0.35.0 brings projects onto the canvas',
    kicker: 'Release newsletter',
    date: 'Oct. 30, 2026',
    version: '0.35.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas with its project navigation and component configuration panels.',
    description: 'A visual project canvas, reusable pattern contracts, direct manipulation and clearer project organization.',
    keywords: ['release', '0.35.0', 'canvas', 'patterns', 'projects', 'drag and drop', 'sticky notes', 'print'],
    subtitle: 'Arrange whole projects visually, reuse governed patterns and edit page structure more directly.',
    sections: [
      {
        title: 'Projects become a visual workspace',
        body: [
          'Projects now open on an infinite canvas where every page appears as a responsive frame. Pan, zoom, fit and auto-arrange the sitemap; switch breakpoints, inspect connections and save the layout for the next session.',
          'Sticky Notes sit beside page frames for working context. They support Markdown, colors, resizing and direct editing without becoming part of the published page.',
        ],
      },
      {
        title: 'Patterns become portable contracts',
        body: [
          'Page Title, Overview Card, Navigation Tree, Overflow Menu and Verification Dialog are now first-class patterns. Each carries explicit areas, action rules and a versioned contract that the editor, React package and MCP index share.',
          'Validation and migrations keep imported pattern content predictable while still allowing supported text, metadata and action changes per instance.',
        ],
      },
      {
        title: 'Direct editing with clearer intent',
        body: [
          'Components can be dragged on the page or reordered from the Layers tree, with the same placement indicators, pattern rules, history and undo behavior. Context menus and keyboard shortcuts expose equivalent move commands.',
          'Text remains a drag surface on a single click and enters inline editing on a double-click. Containers select as containers, so selection and editing no longer compete for the same gesture.',
        ],
      },
      {
        title: 'Projects and output stay organized',
        body: [
          'Favorite, hide, tag and manually order projects. Project Cards group Favorite, Edit and More options in the shared Card action zone, and the same opt-in action treatment is available from Card configurators.',
          'Print preview shows Letter and A4 output before opening the browser dialog. Published pages print completely in light mode without editor controls, while the new Dispatch sports blog and Word finder provide richer examples to build from.',
        ],
      },
    ],
  },
  {
    "id": "release-034-labs-and-component-refinements",
    "slug": "a1-034-labs-and-component-refinements",
    "title": "A1 0.34.0 opens Labs",
    "kicker": "Release newsletter",
    "date": "Oct. 12, 2026",
    "version": "0.34.0",
    "image": "/blog/labs-tabs.png",
    "imageAlt": "The A1 Labs tab styling experiment with folder tabs and a content panel.",
    "description": "A dedicated home for 51 interface experiments, flexible table pagination and refinements to everyday controls.",
    "keywords": [
      "release",
      "0.34.0",
      "labs",
      "experiments",
      "pagination",
      "tabs",
      "code",
      "accessibility"
    ],
    "subtitle": "Explore interface ideas in Labs and use the shared component improvements in A1.",
    "sections": [
      {
        "title": "A dedicated home for experiments",
        "body": [
          "A1 Labs is now available at labs.a1design.app with 51 configurable studies. The gallery covers AI feedback, page loading, forms, data tables, navigation, motion and token presentation. Searchable categories and tags help you find related ideas.",
          "Each experiment keeps its implementation and styles isolated so a validated pattern can be brought into A1. Theme, appearance and responsive controls help compare behavior. Labs maintains its own version history and release notes; its current version is 0.73.2."
        ]
      },
      {
        "title": "Page navigation that fits the table",
        "body": [
          "DataTable can place pagination above, below or on both sides of its rows. Inline placement puts the controls beside filters when space is available and wraps them on smaller screens.",
          "The pagination size is configurable. Applications can also provide custom page controls through renderPagination while retaining the table’s result count, page-size selection, sorting and filtering."
        ]
      },
      {
        "title": "Clearer feedback in everyday components",
        "body": [
          "Current tabs remain visually steady on hover and do not emit another change when reselected. Header categories stay open when a click follows hover, and toolbar selections are easier to distinguish in dark mode.",
          "Bordered buttons now match the standard control heights and DataTable zebra rows stripe the intended rows. TopHeader accepts composed end content, including appearance controls."
        ]
      },
      {
        "title": "Code and layouts that hold together",
        "body": [
          "Wrapped code preserves indentation and keeps line numbers aligned. Read-only code that overflows becomes keyboard-scrollable, with a named region and a visible focus indicator.",
          "Document-scroll headers remain sticky, responsive previews fit the available height as well as width, and automatic verification flows can omit StatusBar’s pause control. Reduced-motion behavior remains available."
        ]
      }
    ]
  },

  {
    id: 'release-033-custom-blocks-and-figma',
    slug: 'a1-033-custom-blocks-and-figma-standards',
    title: 'A1 0.33.0 adds custom blocks and Figma standards',
    kicker: 'Release newsletter',
    date: 'Sep 25, 2026',
    version: '0.33.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas with page structure and component configuration controls.',
    description: 'A sandbox for specialized interfaces, working showcase examples and clearer contracts for building components in Figma.',
    keywords: ['release', '0.33.0', 'custom block', 'figma', 'components', 'sandbox', 'editor'],
    subtitle: 'Custom blocks extend what a page can express while component contracts keep the surrounding system consistent.',
    sections: [
      {
        title: 'A bounded place for custom interfaces',
        body: [
          'CustomBlock accepts markup, CSS and JavaScript inside a sandboxed document. Its styles stay isolated from the surrounding page, while scoped theme tokens and tokenized heights connect the result to A1.',
          'The component is available in the configurator and editor, with source controls and code/JSON workflows. Agent guidance reserves it for explicit gaps in the existing component model.',
        ],
      },
      {
        title: 'Examples that show the boundary',
        body: [
          'The A1 Showcase now includes a seating map with keyboard selection, unavailable seats and a live summary. A second example uses a custom visual banner alongside standard A1 headings, cards and actions.',
          'These pages demonstrate two different uses of custom source while leaving ordinary page structure to the component library.',
        ],
      },
      {
        title: 'Consistent construction in Figma',
        body: [
          'The new Figma Standards article covers component organization, presentation, nested elements, properties, interaction states and handoff. The Button and Checkbox proof-of-concept assets use documented state and property contracts.',
          'Bounded Checkbox slots declare preferred child instances and defaults. The bridge tracks stable component keys so duplicate asset names do not determine which contract applies.',
        ],
      },
    ],
  },
  {
    id: 'release-032-editor-and-components',
    slug: 'a1-032-editor-components-and-help',
    title: 'A1 0.32.0 makes structured creation easier',
    kicker: 'Release newsletter',
    date: 'Sep 11, 2026',
    version: '0.32.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas with a page structure and component configuration controls.',
    description: 'A clearer Help experience, responsive Grid Items, Avatar support, and a more reliable A1-to-Figma handoff.',
    keywords: ['release', '0.32.0', 'editor', 'help', 'grid item', 'avatar', 'figma', 'responsive'],
    subtitle: 'This release makes component-led page creation easier to learn, configure, and carry between A1 and Figma.',
    sections: [
      {
        title: 'Help that is easier to find and share',
        body: [
          'Help topics now open as individual pages with stable links. The Help index presents searchable titles and summaries, while each article keeps related guidance close without hiding the main content in accordions.',
          'The result is a documentation experience that works better for direct links, search, and focused reading across device sizes.',
        ],
      },
      {
        title: 'Responsive structure and identity',
        body: [
          'Grid Item is now a first-class component. Its configurator can shape the parent grid, manage multiple items, and assign inherited column spans at every A1 breakpoint. The editor exposes the same responsive contract.',
          'The new Avatar component supports shared image-library assets, accessible initials fallbacks, and a more distinct xs-through-xl scale for compact lists through prominent profile views.',
        ],
      },
      {
        title: 'A more dependable Figma round trip',
        body: [
          'A1-to-Figma imports now arrange pages as named, non-overlapping sections and preserve more responsive component metadata. Button containers choose their direction from the imported width, while typography retains breakpoint-specific sizing.',
          'Icons now transfer consistently across links, buttons, badges, and cards, and synchronization safely handles Figma nodes that disappear during document changes.',
        ],
      },
    ],
  },
  {
    id: 'release-030-figma-round-trip',
    slug: 'a1-030-closes-the-figma-loop',
    title: 'A1 0.30.0 closes the Figma loop',
    kicker: 'Release newsletter',
    date: 'Jul 24, 2026',
    version: '0.30.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas showing a structured page and its configuration panel.',
    description: 'How editable A1 JSON, the local bridge, and broader component coverage turn Figma handoff into a practical round trip.',
    keywords: ['release', '0.30.0', 'figma', 'json', 'playground', 'code connect', 'components', 'editor'],
    subtitle: 'This release connects design assets, structured page definitions, configurators, and the editor so supported component work can travel in both directions.',
    sections: [
      {
        title: 'A working round trip',
        body: [
          'The Component JSON workflow has grown beyond a proof of concept. Supported Figma instances export as A1 page-definition nodes, their editable properties and content can be reviewed in a1-web, and valid JSON can render back onto the Figma canvas or update the selected instance.',
          'The JSON Playground adds a neutral inspection point for a single node, a node bundle, or a complete page definition. From there, Send to Figma queues the validated payload through the localhost bridge for the open plugin, keeping the browser and Figma sides separated by a small, inspectable contract.',
        ],
      },
      {
        title: 'Coverage that behaves like the system',
        body: [
          'New Figma assets and Code Connect templates cover more typography, navigation, actions, inputs, feedback, data, and layout components. The work is not only about drawing more component sets: shared color and geometry variables, dark-mode validation, component properties, and documented runtime gaps keep each asset tied to the React contract.',
          'The bridge also handles practical composition details such as ordered Section content, Dialog body and footer actions, group option reconciliation, selected values, Menu dividers, Top Header actions, and the fill-versus-hug sizing rules that determine whether a component should stretch inside its parent.',
          'A new Figma category in Foundations makes the workflow easier to discover. Its plugin article documents Build & Fix, Audit, Publish, Patterns, JSON exchange, and local page sync, while a dedicated Components page reserves a home for embedded views from the published Figma library.',
        ],
      },
      {
        title: 'A handoff with visible boundaries',
        body: [
          'A round trip is useful only when its limits are honest. Runtime behavior such as event handlers, portal positioning, live data, keyboard interaction, and arbitrary application logic remains owned by React and the host app. The Figma workflow records those gaps instead of inventing visual substitutes that look complete but cannot ship.',
          'That boundary makes the workflow safer for both designers and developers: visual decisions remain editable in design, structured decisions remain reviewable as JSON, and behavior stays with the runtime that can test it.',
        ],
      },
    ],
  },
  {
    id: 'virtual-team-better-questions',
    slug: 'virtual-team-asks-better-questions',
    title: 'Better tickets start with better questions',
    kicker: 'Feature note',
    date: 'Jul 24, 2026',
    version: '0.30.0',
    image: '/help/backlog-board.png',
    imageAlt: 'The A1 backlog board with tickets organized into workflow lanes.',
    description: 'The development backlog now brings Product Owner and engineering reviews together before Build with AI creates a plan.',
    keywords: ['release', '0.30.0', 'backlog', 'product owner', 'engineer', 'codex', 'planning', 'virtual team'],
    subtitle: 'The virtual team is most useful when it improves the question before it tries to improve the answer.',
    sections: [
      {
        title: 'Product questions before implementation',
        body: [
          'The Virtual Product Owner reviews a ticket for missing product intent, users, value, scope, and acceptance signals. When clarification is genuinely useful, it asks no more than two specific questions and keeps them with the ticket so answers can inform later planning.',
          'The review includes the existing discussion and avoids repeating questions that have already been answered. Build with AI can then warn when the Product Owner review has not run or important questions remain unresolved instead of quietly treating an incomplete ticket as ready.',
        ],
      },
      {
        title: 'Engineering guidance without overbuilding',
        body: [
          'The virtual engineer classifies the work, asks only blocking questions, accepts manual direction, and appends supplemental guidance to the existing build instructions. It does not replace the plan or add styling advice to work that has nothing to do with presentation.',
          'The engineer also uses the repository’s ponytail guidance: prefer the smallest viable implementation, native platform behavior, and existing system contracts before adding dependencies or abstractions. The goal is a better next step, not a longer plan.',
        ],
      },
      {
        title: 'Local, read-only, and recoverable',
        body: [
          'Both reviews use the local Codex bridge in development with read-only sandboxing and strict response schemas. Connection, thinking, and validation states remain visible so a slow or unavailable model does not look like a frozen interface.',
          'When the bridge is offline or its response cannot be used, the deterministic Product Owner and local planner remain available. Older Supabase workspaces can also keep the generated questions before applying the optional review-stamp migration.',
        ],
      },
    ],
  },
  {
    id: 'dispatch-editorial-theme',
    slug: 'dispatch-editorial-theme',
    title: 'Dispatch gives A1 an editorial voice',
    kicker: 'Theme note',
    date: 'Jul 24, 2026',
    version: '0.30.0',
    image: '/help/project-pages.png',
    imageAlt: 'Project pages in A1, where a project theme can be applied and reviewed.',
    description: 'A closer look at the warm paper, ink, azure, highlighter yellow, and typography decisions behind the new Dispatch theme.',
    keywords: ['release', '0.30.0', 'dispatch', 'theme', 'accessibility', 'color', 'typography', 'tokens'],
    subtitle: 'Dispatch shows how far a product can change its voice while keeping the same A1 components, semantics, and accessibility expectations.',
    sections: [
      {
        title: 'Warm paper, ink, and one confident blue',
        body: [
          'Dispatch starts with a cream page and dark ink instead of a cool white interface. A single azure ramp drives both actions and information, while a highlighter-yellow warning accent carries dark text for the “important” moments the theme is designed to emphasize.',
          'Secondary buttons use a soft grey solid fill rather than the default outline. That small change gives the theme a more editorial, publication-like rhythm without asking consumers to create a new Button variant.',
        ],
      },
      {
        title: 'Typography changes the voice',
        body: [
          'Zilla Slab Light gives display text an expressive newspaper character, Geist SemiBold keeps headings and actions crisp, and Atkinson Hyperlegible keeps longer body copy comfortable to read. The three roles are assigned through theme tokens, so components inherit the typography without local font rules.',
          'The result feels substantially different from the default system even though component markup and props stay the same. That is the useful promise of a theme: change expression without renegotiating behavior.',
        ],
      },
      {
        title: 'Accessibility is part of the palette',
        body: [
          'The azure anchor was moved deeper than the source inspiration so white button labels and blue links both clear WCAG AA on the cream surface. Muted neutrals and link colors were also tested on raised surfaces, and component-level tokens that had baked-in default colors were remapped to the theme ramp.',
          'Dispatch is intentionally light-mode only. Its themed component gallery reports no automated color-contrast violations across the tested elements, while the normal reminder still applies: automated checks cannot replace review of content, motion, interaction, and assistive-technology behavior.',
        ],
      },
    ],
  },
  {
    id: 'local-ai-icon-finder',
    slug: 'local-ai-icon-finder',
    title: 'Local Codex icon finding in the editor',
    kicker: 'Feature note',
    date: 'Jul 8, 2026',
    version: 'A1-409 follow-up',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas with the configuration panel open.',
    description: 'How the icon picker now uses the local Codex bridge to suggest real built-in and project custom icons without requiring a browser API key.',
    keywords: ['icons', 'custom icons', 'ai', 'codex', 'local bridge', 'tokens', 'material symbols', 'editor', 'api'],
    subtitle: 'The editor can now help choose icons from plain-language intent while keeping selection local, validated, token-reported, and easy to replace with an API-backed service later.',
    sections: [
      {
        title: 'Where to use it',
        body: [
          'Use Find an icon with AI anywhere the editor shows an Icon field in the Configure panel. It is meant for everyday component work: button icons, card icons, navigation affordances, empty states, status panels, and small action controls where the right built-in or project custom icon is hard to remember by name.',
          'The flow is intentionally narrow. You describe the intent, A1 asks the local Codex bridge for candidate built-in and active-project custom icons, validates every returned name against the local registries, and shows the icon usage guidance for Material Symbols when one exists. The result also reports elapsed time and token usage when Codex exposes it in the JSON event stream.',
        ],
      },
      {
        title: 'Why local helps',
        body: [
          'Local Codex icon search is low-risk AI: Codex is not generating production UI, changing page structure, or creating arbitrary artwork. It is ranking a known set of allowed icon names. That makes it a good place to use local assistance because the design-system contract still owns the result.',
          'The biggest benefits are speed, traceability, and safety. Designers can ask for “secure checkout”, “download report”, or “empty inbox” instead of scanning two thousand icon names. The browser does not need an API key for this flow, Codex runs behind the localhost bridge, token usage is surfaced after each ask when available, and invalid or invented icon names are filtered out before they ever reach the component.',
        ],
      },
      {
        title: 'What it cannot do',
        body: [
          'The finder cannot guarantee the perfect semantic choice. It can suggest plausible icons, but a human still needs to check whether the symbol matches the action, label, tone, and accessibility context. It also cannot make a missing Material Symbol or custom icon exist; if the concept needs bespoke artwork, create it in the custom icon workflow first.',
          'Codex can still return names that are close but not valid, or the bridge may be offline. A1 handles this by requiring structured output at the bridge and validating every name in the browser. It cannot guarantee the perfect semantic choice, and it cannot replace human review of whether the symbol matches the action, label, tone, and accessibility context.',
        ],
      },
      {
        title: 'Can this become a standard API feature?',
        body: [
          'Nothing about this method prevents a standard API-backed approach. The useful boundary is already in the app: the UI asks for candidates, the bridge/service returns icon names plus reasons and usage, and the registry validator decides what can be displayed. A server-side API version could keep the same response shape while swapping the local Codex bridge for a hosted model call.',
          'The main differences would be operational, not architectural: API auth moves to a backend, rate limits and cost controls become explicit, and token accounting comes directly from the provider response instead of Codex JSON events. The same validation, guidance lookup, “show more” avoidance list, and editor apply flow would still work.',
        ],
      },
    ],
  },
  {
    id: 'search-shortcuts-and-walkthroughs',
    slug: 'search-shortcuts-and-walkthroughs',
    title: 'Search, shortcuts, and walkthroughs',
    kicker: 'Release newsletter',
    date: 'Jun 29, 2026',
    version: '0.18.0',
    image: '/blog/a1-global-search-open.png',
    imageAlt: 'The A1 global search overlay open on the home page.',
    description: 'How global search, keyboard shortcuts, and generated walkthrough videos make A1 easier to navigate and explain.',
    keywords: ['search', 'shortcut', 'walkthrough', 'video', 'newsletter', 'release'],
    subtitle: 'A newsletter-style look at the A1 release work that makes the app easier to navigate, explain, and demo.',
    sections: [
      {
        title: 'Why this release matters',
        body: 'A1 has grown into a product workspace, not just a component catalog. As the surface area expands, people need faster ways to find work, jump between tools, and understand what changed in each release. Global search and keyboard shortcuts make the app feel smaller. Walkthrough videos make new workflows easier to share.',
      },
      {
        title: 'What changed',
        body: 'Search now reaches across pages, foundations, component categories, components, projects, labels, rules, and backlog work. The first result is automatically selected, so a keyboard user can type a term and press Enter without moving focus. The same release adds a visible keyboard menu, shortcut labels, and a repeatable video pipeline for feature demos.',
        image: '/blog/a1-global-search-button.png',
        imageAlt: 'The A1 global search results showing Button as the selected match.',
      },
    ],
    video: '/blog/a1-global-search.mp4',
  },
  {
    id: 'governed-creation-015',
    slug: 'governed-creation-gets-sharper',
    title: 'Governed creation gets sharper',
    kicker: 'Release newsletter',
    date: 'Jun 25, 2026',
    version: '0.15.0',
    image: '/help/project-pages.png',
    imageAlt: 'A1 project pages in the editor workspace.',
    description: 'A look back at richer project data, custom icons, virtual teammates, and component proposal groundwork in A1 0.15.0.',
    keywords: ['release', '0.15.0', 'projects', 'data', 'icons', 'virtual team', 'components'],
    subtitle: 'A1 0.15.0 pushed the app further from component catalog toward governed product-building workspace.',
    sections: [
      {
        title: 'A more realistic project workspace',
        body: 'The release added the Northstar Motors vehicle sample and a wide Vehicles dataset, giving the editor a richer end-to-end exercise: inventory pages, detail pages, image galleries, specifications, and data-bound cards. That matters because the editor needs real-ish content pressure to reveal gaps in layout, binding, navigation, and preview behavior.',
      },
      {
        title: 'Custom icons and virtual teammates',
        body: 'Project-scoped custom icon fonts made symbols practical for individual workspaces, while the virtual team expanded into data, architecture, design, and release-note review. The theme across the release was the same: make creation easier, but keep it inside reviewable A1 rules.',
        image: '/help/image-library.png',
        imageAlt: 'The A1 image library used by project workspaces.',
      },
    ],
  },
  {
    id: 'navigation-and-system-map-014',
    slug: 'navigation-and-system-map',
    title: 'Navigation, foundations, and the system map',
    kicker: 'Release newsletter',
    date: 'Jun 24, 2026',
    version: '0.14.0',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The editor projects menu in A1.',
    description: 'How the 0.14.0 release clarified the app structure, foundation stories, and the design system architecture.',
    keywords: ['release', '0.14.0', 'navigation', 'foundations', 'system map', 'themes'],
    subtitle: 'A1 0.14.0 was about making the system easier to understand before making it bigger.',
    sections: [
      {
        title: 'A clearer main menu',
        body: 'The old resource-heavy navigation became focused groups: Explore, Foundations, Components, and Editors. That change made room for the product workspace to grow without burying core destinations. It also gave the Information Architect teammate a more concrete IA model to audit.',
      },
      {
        title: 'Foundations became easier to reason about',
        body: 'The release added a System map foundation page and expanded color architecture documentation. Foundations stopped being only reference pages and started becoming a visual explanation of how tokens, themes, labels, rules, components, patterns, and projects fit together.',
        image: '/help/editor-canvas.png',
        imageAlt: 'An A1 editor canvas showing a composed page.',
      },
    ],
  },
  {
    id: 'patterns-and-backlog-loop',
    slug: 'patterns-and-backlog-loop',
    title: 'Patterns and the backlog loop',
    kicker: 'Release newsletter',
    date: 'Jun 20, 2026',
    version: '0.13.0',
    image: '/help/patterns.png',
    imageAlt: 'The A1 patterns page.',
    description: 'A release story about reusable patterns, backlog review, and the operating rhythm around design-system work.',
    keywords: ['release', 'patterns', 'backlog', 'review', 'workflow', 'virtual team'],
    subtitle: 'Earlier release work connected reusable UI patterns with the backlog loop that keeps the system honest.',
    sections: [
      {
        title: 'Patterns made reuse concrete',
        body: 'Patterns gave the editor a middle layer between raw components and full pages. They let teams capture repeatable compositions, keep important structure locked, and still edit the content that makes each instance useful.',
      },
      {
        title: 'Backlog review became part of the product',
        body: 'The backlog gained stronger board views, virtual review helpers, and status cleanup that reads the changelog. The result is a tighter loop: discover a product or system issue, file it, review it, ship it, and let release notes move the work forward.',
        image: '/help/backlog-board.png',
        imageAlt: 'The A1 backlog board with ticket columns.',
      },
    ],
  },
  {
    id: 'projects-patterns-and-editor-012',
    slug: 'projects-patterns-and-editor',
    title: 'Projects, patterns, and the editor mature',
    kicker: 'Release newsletter',
    date: 'Jun 22, 2026',
    version: '0.12.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas with page content selected.',
    description: 'The 0.12.0 release tightened the editor experience around projects, page composition, and reusable structure.',
    keywords: ['release', '0.12.0', 'editor', 'projects', 'patterns', 'canvas'],
    subtitle: 'A1 0.12.0 continued turning the editor into the center of everyday system work.',
    sections: [
      {
        title: 'The editor became more dependable',
        body: 'The release focused on the surfaces people touch while composing real pages: project navigation, reusable patterns, page structure, and canvas editing. It made the app feel less like a demo and more like a workspace where system decisions can be used repeatedly.',
      },
      {
        title: 'Reusable work moved closer to the canvas',
        body: 'Patterns and editor-side affordances made it easier to reuse good structure instead of rebuilding it from scratch. That direction set up later work around pattern locking, shared history, and governed creation.',
        image: '/help/patterns.png',
        imageAlt: 'The A1 patterns page showing reusable patterns.',
      },
    ],
  },
  {
    id: 'shared-workspace-foundation-011',
    slug: 'shared-workspace-foundation',
    title: 'The shared workspace foundation',
    kicker: 'Release newsletter',
    date: 'Jun 22, 2026',
    version: '0.11.0',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The A1 editor menu opened from the top navigation.',
    description: 'A release about making A1 collaborative enough for real teams: accounts, shared state, images, and project persistence.',
    keywords: ['release', '0.11.0', 'shared workspace', 'accounts', 'sync', 'supabase'],
    subtitle: 'A1 0.11.0 was infrastructure-heavy, but it changed the product promise.',
    sections: [
      {
        title: 'From local workspace to shared system',
        body: 'The app moved toward signed-in, shared workspace behavior. Projects, patterns, themes, and images could be treated as common team assets rather than isolated browser state. That foundation is what later made shared labels, history, and backlog workflows make sense.',
      },
      {
        title: 'Collaboration became a product requirement',
        body: 'Presence, safe re-hydration, cloud sync, and account flows pointed A1 toward collaborative product work. The goal was not simply storage; it was making the design system usable by a team without losing the guardrails of the editor.',
        image: '/help/project-pages.png',
        imageAlt: 'A1 project pages listed in the editor workspace.',
      },
    ],
  },
  {
    id: 'help-and-backlog-010',
    slug: 'help-and-backlog',
    title: 'Help, screenshots, and the backlog arrive',
    kicker: 'Release newsletter',
    date: 'Jun 21, 2026',
    version: '0.10.0',
    image: '/help/backlog-board.png',
    imageAlt: 'The A1 backlog board with status columns.',
    description: 'The 0.10.0 release replaced static roadmap thinking with a real backlog and began tying help content to live screenshots.',
    keywords: ['release', '0.10.0', 'backlog', 'help', 'screenshots', 'roadmap'],
    subtitle: 'A1 0.10.0 made product feedback and product education part of the app itself.',
    sections: [
      {
        title: 'The backlog became real',
        body: 'The old roadmap page gave way to a ticket tracker with statuses, queues, voting, Q&A, notifications, and local sync. That made A1 work visible inside A1, instead of scattering product decisions across files and chats.',
      },
      {
        title: 'Help started using the product',
        body: 'The first Playwright-powered Help screenshots made documentation less abstract. Instead of describing a stale UI, Help could show captured app states and be refreshed as workflows changed.',
        image: '/help/open-editor-menu.png',
        imageAlt: 'A Help screenshot showing the editor menu.',
      },
    ],
  },
  {
    id: 'component-polish-009',
    slug: 'component-polish-and-editor-fit',
    title: 'Component polish and editor fit',
    kicker: 'Release newsletter',
    date: 'Jun 20, 2026',
    version: '0.9.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas and configuration panel.',
    description: 'A focused release on sticky actions, card behavior, header state, and making code examples easier to work with.',
    keywords: ['release', '0.9.0', 'card', 'top header', 'code', 'editor'],
    subtitle: 'A1 0.9.0 refined how component details behave inside real editor surfaces.',
    sections: [
      {
        title: 'Polish where composition gets tricky',
        body: 'Sticky actions were scoped to the canvas, card hero badges gained more flexibility, selected header state improved, and code blocks became less noisy. These are the kinds of changes that make the system feel quieter during repeated work.',
      },
      {
        title: 'Small component changes, larger product effect',
        body: 'Each fix was modest on its own, but together they reduced friction in the places users were already spending time: configuring components, reading generated code, and editing pages.',
      },
    ],
  },
  {
    id: 'collapsible-code-finish-0082',
    slug: 'collapsible-code-finish',
    title: 'Collapsible code gets finished',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.8.2',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas.',
    description: 'The 0.8.2 patch finished the Collapsible Code wiring in configurators and generated editor snippets.',
    keywords: ['release', '0.8.2', 'code', 'collapsible', 'editor'],
    subtitle: 'A small patch can matter when it makes dense implementation output easier to read.',
    sections: [
      {
        title: 'Less wall-of-code fatigue',
        body: 'The Code configurator gained Collapsible and Collapsed lines controls, and the editor read-only React snippet view adopted collapsible output. Big generated bundles became scannable instead of overwhelming.',
      },
      {
        title: 'Configurator parity matters',
        body: 'The release was small, but it kept the component configurator aligned with the design-system API. That keeps docs, examples, and editor behavior from drifting apart.',
      },
    ],
  },
  {
    id: 'home-and-theme-layout-0081',
    slug: 'home-and-theme-layout-tweaks',
    title: 'Home and theme layout tweaks',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.8.1',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The A1 editor entry point.',
    description: 'The 0.8.1 patch cleaned up Home platform copy layout and the Themes list action alignment.',
    keywords: ['release', '0.8.1', 'home', 'themes', 'layout'],
    subtitle: 'A1 0.8.1 was a tiny visual cleanup release, the kind that makes a product feel more deliberate.',
    sections: [
      {
        title: 'Home read less forced',
        body: 'The Home Platforms section stopped forcing centered heading and body copy, which gave the content a calmer editorial rhythm.',
      },
      {
        title: 'Theme actions aligned with intent',
        body: 'The Themes list New theme action moved into a left-aligned ButtonContainer, matching the way people scan and act on workspace lists.',
      },
    ],
  },
  {
    id: 'ai-gating-and-grid-008',
    slug: 'ai-gating-and-grid-controls',
    title: 'AI gating and grid controls',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.8.0',
    image: '/help/image-library.png',
    imageAlt: 'The A1 image library.',
    description: 'The 0.8.x releases made AI optional by default, improved collapsible code, and added practical layout controls.',
    keywords: ['release', '0.8.0', '0.8.1', '0.8.2', 'ai', 'grid', 'code'],
    subtitle: 'A1 0.8.x balanced power with restraint: useful AI hooks, but no surprise API calls.',
    sections: [
      {
        title: 'AI became opt-in',
        body: 'AI entry points were hidden unless explicitly enabled, protecting users from accidental API usage. That decision shaped later local-first AI work: powerful when requested, quiet when not.',
      },
      {
        title: 'The editor gained better layout and code tools',
        body: 'Grid alignment controls, collapsible code blocks, and improved inline editable text made the editor more practical. The release also cleaned up smaller home and theme-list layout issues.',
      },
    ],
  },
  {
    id: 'shared-history-007',
    slug: 'shared-history',
    title: 'Shared history begins',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.7.0',
    image: '/help/project-pages.png',
    imageAlt: 'The A1 project pages workspace.',
    description: 'The 0.7.0 release introduced shared edit history with user attribution for pages and patterns.',
    keywords: ['release', '0.7.0', 'history', 'shared', 'collaboration', 'patterns'],
    subtitle: 'A1 0.7.0 made changes easier to trust because the app could show who changed what.',
    sections: [
      {
        title: 'History became shared context',
        body: 'Edit history moved beyond a local undo stack. Page and pattern edits could be logged with user attribution, restored, renamed, and reviewed by everyone in the shared workspace.',
      },
      {
        title: 'Trust is a product feature',
        body: 'For a governed design system, shared history is more than convenience. It lets a team understand how a page or pattern evolved, and it makes experimentation safer.',
      },
    ],
  },
  {
    id: 'presence-and-rehydrate-006',
    slug: 'presence-and-safe-rehydrate',
    title: 'Presence and safe re-hydration',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.6.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas.',
    description: 'The 0.6.0 release started the live collaboration story with editor presence and safer cloud updates.',
    keywords: ['release', '0.6.0', 'presence', 'collaboration', 'sync'],
    subtitle: 'A1 0.6.0 asked a simple collaboration question: can the editor update without clobbering active work?',
    sections: [
      {
        title: 'Presence made collaboration visible',
        body: 'The editor began showing who else was on the same page. That changed the workspace from an isolated editor into something closer to a shared room.',
      },
      {
        title: 'Safe updates mattered first',
        body: 'Cloud changes could be adopted automatically only when the local editor was not mid-edit. It was not full CRDT collaboration yet, but it established the rule that sync should never destroy active work.',
      },
    ],
  },
  {
    id: 'shared-cloud-workspace-005',
    slug: 'shared-cloud-workspace',
    title: 'The cloud workspace takes shape',
    kicker: 'Release newsletter',
    date: 'Jun 19, 2026',
    version: '0.5.0',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The A1 editor projects menu.',
    description: 'The 0.5.0 release introduced accounts, Supabase-backed sync, shared workspace storage, analytics, and richer editor configuration.',
    keywords: ['release', '0.5.0', 'cloud sync', 'accounts', 'supabase', 'analytics'],
    subtitle: 'A1 0.5.0 was the moment the app stopped being only local.',
    sections: [
      {
        title: 'Accounts and shared data arrived',
        body: 'Optional Supabase configuration introduced account flows, cloud sync, shared workspace state, image storage, and an invite-only gate. The app still worked locally, but a live team workspace was now possible.',
      },
      {
        title: 'Editor details kept improving',
        body: 'The same release added project JSON views, paragraph weight controls, DefinitionList links, improved inline editing selection, and TODO filtering. It mixed infrastructure with practical day-to-day editor improvements.',
      },
    ],
  },
  {
    id: 'component-library-foundation-003',
    slug: 'component-library-foundation',
    title: 'The component library foundation',
    kicker: 'Release newsletter',
    date: 'Jun 17, 2026',
    version: '0.3.0',
    image: '/help/open-editor-menu.png',
    imageAlt: 'The A1 editor menu.',
    description: 'The 0.3.0 release expanded the app around component exploration, editor examples, and early design-system workflows.',
    keywords: ['release', '0.3.0', 'components', 'editor', 'design system'],
    subtitle: 'A1 0.3.0 gave the app more of its design-system shape.',
    sections: [
      {
        title: 'The system became explorable',
        body: 'Component and foundation work began forming a real app surface around the design system. Rather than being only package code, A1 started to present itself as something users could browse, configure, and learn from.',
      },
      {
        title: 'Editor examples connected code to product',
        body: 'Early editor examples helped prove that the component library could be used to author meaningful pages, not just isolated component demos.',
      },
    ],
  },
  {
    id: 'first-public-shape-002',
    slug: 'first-public-shape',
    title: 'The first public shape of A1 web',
    kicker: 'Release newsletter',
    date: 'Jun 15, 2026',
    version: '0.2.0',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The A1 editor entry point.',
    description: 'The 0.2.0 release captured the first recognizable shape of the A1 web app: navigation, system pages, and editor direction.',
    keywords: ['release', '0.2.0', 'start', 'navigation', 'editor'],
    subtitle: 'A1 0.2.0 was where the app started to look like a product rather than a collection of experiments.',
    sections: [
      {
        title: 'A product shell emerged',
        body: 'The release established the early app shell and navigation needed for a design-system workspace. It gave the system somewhere to live and gave future features a predictable place to land.',
      },
      {
        title: 'The editor direction was already visible',
        body: 'Even early on, the center of gravity was clear: use A1 components and tokens to create structured pages, then keep those pages inside system rules.',
      },
    ],
  },
  {
    id: 'legacy-v013',
    slug: 'legacy-v013-release',
    title: 'Legacy release: the backlog loop hardens',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.13.0',
    image: '/help/backlog-board.png',
    imageAlt: 'The A1 backlog board.',
    description: 'A legacy release cycle focused on backlog maturity, duplicate handling, and stronger virtual product-owner workflows.',
    keywords: ['legacy', 'v0.13.0', 'backlog', 'product owner', 'duplicates'],
    subtitle: 'The legacy v0.13.0 notes show A1 becoming more serious about product operations.',
    sections: [
      {
        title: 'Backlog quality improved',
        body: 'Duplicate detection, merge flows, and product-owner review made backlog work easier to maintain. The app began treating product operations as part of the system, not an external chore.',
      },
      {
        title: 'Agent handoff became clearer',
        body: 'Build-with-AI prompts converted tickets into implementation-ready context. It was a pragmatic shift away from trying to run autonomous work inside the app and toward giving coding agents better instructions.',
      },
    ],
  },
  {
    id: 'legacy-v0121',
    slug: 'legacy-v0121-release',
    title: 'Legacy release: help screenshots expand',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.12.1',
    image: '/help/project-pages.png',
    imageAlt: 'A Help screenshot showing project pages.',
    description: 'A legacy patch release expanded Help screenshots across desktop and mobile workflows.',
    keywords: ['legacy', 'v0.12.1', 'help', 'screenshots', 'mobile'],
    subtitle: 'The v0.12.1 patch made Help more visual and less dependent on prose alone.',
    sections: [
      {
        title: 'Screenshots covered more workflows',
        body: 'Help captures expanded to Projects, the Editor menu, project pages, the canvas, Patterns, Image library, and Backlog. Desktop and mobile screenshots gave documentation better coverage across breakpoints.',
      },
      {
        title: 'Docs became refreshable',
        body: 'Because the screenshots came from Playwright, Help could be refreshed against the running app rather than maintained as static hand-made images.',
      },
    ],
  },
  {
    id: 'legacy-v011',
    slug: 'legacy-v011-release',
    title: 'Legacy release: virtual team foundations',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.11.0',
    image: '/help/backlog-board.png',
    imageAlt: 'The A1 backlog board.',
    description: 'A legacy release about the first virtual product-owner loops and backlog review mechanics.',
    keywords: ['legacy', 'v0.11.0', 'virtual team', 'product owner', 'backlog'],
    subtitle: 'The v0.11.0 notes show the beginning of local virtual review inside A1.',
    sections: [
      {
        title: 'The product owner moved into the app',
        body: 'A deterministic virtual Product Owner could review backlog items, set priority and size, and ask value questions. It was local-only, but it established the persona pattern used by later virtual teammates.',
      },
      {
        title: 'Questions became structured',
        body: 'Persona questions could be answered inline with options, keeping clarification tied to the ticket rather than scattered elsewhere.',
      },
    ],
  },
  {
    id: 'legacy-v010',
    slug: 'legacy-v010-release',
    title: 'Legacy release: help and roadmap shift',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.10.0',
    image: '/help/open-editor-menu.png',
    imageAlt: 'The editor menu captured for Help.',
    description: 'A legacy release that moved from roadmap markdown toward app-native help and backlog workflows.',
    keywords: ['legacy', 'v0.10.0', 'help', 'roadmap', 'backlog'],
    subtitle: 'The v0.10.0 release was a transition from static documentation toward live product surfaces.',
    sections: [
      {
        title: 'Roadmap thinking changed',
        body: 'The old roadmap page was removed in favor of a live backlog. That made prioritization and feedback part of the product instead of a separate markdown artifact.',
      },
      {
        title: 'Help gained its first captured visuals',
        body: 'The Help screenshot proof of concept began with editor entry points, pointing toward the richer visual docs that came later.',
      },
    ],
  },
  {
    id: 'legacy-v009',
    slug: 'legacy-v009-release',
    title: 'Legacy release: component refinements',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.9.0',
    image: '/help/editor-canvas.png',
    imageAlt: 'The A1 editor canvas.',
    description: 'A legacy release focused on component behavior details that matter inside the editor.',
    keywords: ['legacy', 'v0.9.0', 'components', 'card', 'code', 'header'],
    subtitle: 'The v0.9.0 release cleaned up component details that become highly visible in a product workspace.',
    sections: [
      {
        title: 'Better behavior at composition time',
        body: 'Sticky actions, Card hero badges, selected TopHeader state, and collapsible Code all reduced friction in day-to-day page composition and documentation.',
      },
      {
        title: 'Small details compound',
        body: 'These refinements were not flashy, but they made the system more comfortable to use repeatedly.',
      },
    ],
  },
  {
    id: 'legacy-v008',
    slug: 'legacy-v008-release',
    title: 'Legacy release: AI gets a switch',
    kicker: 'Legacy release',
    date: 'Earlier cycle',
    version: 'v0.8.0',
    image: '/help/image-library.png',
    imageAlt: 'The A1 image library.',
    description: 'A legacy release that put AI features behind an explicit flag and improved editor ergonomics.',
    keywords: ['legacy', 'v0.8.0', 'ai', 'grid', 'code', 'inline editable'],
    subtitle: 'The v0.8.0 release set an important boundary: AI should be available, but not surprising.',
    sections: [
      {
        title: 'AI became deliberate',
        body: 'Every AI entry point was gated behind configuration, preventing accidental API usage. That principle still shows up in local-first and opt-in AI workflows throughout A1.',
      },
      {
        title: 'Editor controls kept improving',
        body: 'Collapsible code, Grid vertical alignment, and better editable marked text made the editor easier to use with real content.',
      },
    ],
  },
  {
    id: 'site-origin-story',
    slug: 'the-very-start-of-a1-web',
    title: 'The very start of A1 web',
    kicker: 'Origin story',
    date: 'Jun 8, 2026',
    version: '0.2.0',
    image: '/help/open-editor-projects.png',
    imageAlt: 'The A1 editor projects entry point.',
    description: 'How the site began: a place to prove that tokens, components, and page definitions could become a governed product workspace.',
    keywords: ['origin', 'start', 'site', '0.2.0', 'a1 web'],
    subtitle: 'Before A1 web had a backlog, walkthroughs, virtual teammates, or release newsletters, it needed one convincing idea.',
    sections: [
      {
        title: 'The first idea',
        body: 'The site started as a home for a design system, but the important bet was broader: the same tokens and components used for documentation could also build real product pages. That is why the editor, component registry, and foundations have always lived close together.',
      },
      {
        title: 'The shape was already there',
        body: 'Even in the earliest releases, A1 web was pointing toward a rules-based workspace: browse the system, compose with approved parts, keep work structured as JSON, and make every new feature easier to inspect and govern.',
        image: '/help/open-editor-menu.png',
        imageAlt: 'The early editor menu pattern in A1.',
      },
    ],
  },
]

export function getBlogPostBySlug(slug) {
  return BLOG_POSTS.find((post) => post.slug === slug || post.aliases?.includes(slug)) || null
}
