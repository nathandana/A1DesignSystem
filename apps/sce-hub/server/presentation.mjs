// Private planning content is returned only by the authenticated API.
const planSlides = [
  {
    "type": "opening",
    "subtitle": "Proposed plan for consistent AI-assisted design and development at SCE.",
    "sections": [
      {
        "label": "Connect",
        "items": [
          "Design assets, reusable code and guidance"
        ]
      },
      {
        "label": "Validate",
        "items": [
          "One representative workflow"
        ]
      },
      {
        "label": "Sustain",
        "items": [
          "Ownership and a path forward"
        ]
      }
    ],
    "footer": "Preliminary proposal · November–December 2026",
    "notes": "This proposal connects existing work. It does not imply an enterprise-wide rebuild or an approved commitment.",
    "flow": [
      "Design assets",
      "Reusable code",
      "Rules",
      "Application"
    ],
    "id": "slide-01",
    "title": "Connect the system, prove the workflow",
    "source": "Connect the system, prove the workflow\n\nPrompt: Create an opening slide titled “Connect the system, prove the workflow.” Subtitle: “Proposed plan for consistent AI-assisted design and development at SCE.” Show three outcomes: connect existing design, code and guidance; validate one representative workflow; establish ownership and a sustainable path forward. Illustrate design assets, reusable code and rules feeding into one application. Footer: “Preliminary proposal • November–December 2026.” Avoid implying an enterprise-wide rebuild."
  },
  {
    "type": "categories",
    "subtitle": "Discovery is underway, not complete.",
    "sections": [
      {
        "label": "Starting points",
        "items": [
          "Figma system and extracted guidelines",
          "Product Central and real product examples"
        ]
      },
      {
        "label": "Needs evaluation",
        "items": [
          "Coded components and React quality",
          "Token alignment, documentation and testing"
        ]
      },
      {
        "label": "Needs confirmation",
        "items": [
          "Working access and approved AI tools",
          "Hosting, approvers and maintenance owners"
        ]
      }
    ],
    "footer": "Discovery in progress · Figma review, guideline extraction, website review and stakeholder conversations",
    "notes": "These activities are initial discovery steps. Confirm evidence and access before treating the inventory as complete.",
    "id": "slide-02",
    "title": "Start with what SCE already has",
    "source": "Start with what SCE already has\n\nPrompt: Create three columns titled “Starting points,” “Needs evaluation” and “Needs confirmation.” Starting points: Figma system, extracted guidelines, Product Central and real product examples. Needs evaluation: coded components, React quality, token alignment, documentation and testing. Needs confirmation: working access, approved AI tools, hosting, approvers and maintenance owners. Add a small progress strip: initial Figma review, guideline extraction, website review and stakeholder conversations. State that discovery is underway, not complete."
  },
  {
    "type": "compare",
    "subtitle": "The target changes scope, effort and acceptance criteria.",
    "sections": [
      {
        "label": "Prototype-grade",
        "items": [
          "Demonstrate workflows and test ideas",
          "Use approved sample data; document limitations"
        ]
      },
      {
        "label": "Production-grade",
        "items": [
          "Supported implementation, security and accessibility",
          "Release processes, operational ownership and maintenance"
        ]
      }
    ],
    "footer": "Agree the target before committing to implementation.",
    "notes": "A prototype must not quietly become a production dependency. Production readiness and approval require a separate owner-led decision.",
    "id": "slide-03",
    "title": "Decide whether we are enabling prototypes or production",
    "source": "Decide whether we are enabling prototypes or production\n\nPrompt: Compare two targets. “Prototype-grade” means demonstrating workflows, testing ideas and documenting limitations with approved sample data. “Production-grade” adds supported implementations, security and accessibility requirements, release processes, operational ownership and maintenance. Show that this decision changes scope, effort and acceptance criteria. End with: “Agree the target before committing to implementation.” Note that a prototype must not quietly become a production dependency."
  },
  {
    "type": "process",
    "subtitle": "Proposed initial pilot: one selected web workflow.",
    "sections": [
      {
        "label": "Proposed scope",
        "items": [
          "Approximately 2–3 screens",
          "Primarily existing components",
          "Two reusable patterns or templates; prioritized fixes"
        ]
      },
      {
        "label": "Selection and output",
        "items": [
          "Business relevance and representative complexity",
          "Available access and a named owner",
          "Agreed scope and acceptance criteria"
        ]
      }
    ],
    "footer": "Example workflow only · not a selected SCE product",
    "notes": "The workflow is illustrative, not a commitment to a particular SCE product. Select and agree the pilot before work begins.",
    "flow": [
      "Find a record",
      "Review details",
      "Take an action"
    ],
    "id": "slide-04",
    "title": "Prove one representative workflow first",
    "source": "Prove one representative workflow first\n\nPrompt: Present a proposed initial pilot: one selected web workflow, approximately two or three screens, primarily existing components, two reusable patterns or templates, and a small prioritized set of fixes. Illustrate “Find a record → review details → take an action,” clearly labeled as an example, not a selected SCE product. List selection criteria: business relevance, representative complexity, available access and a named owner. Output: agreed pilot scope and acceptance criteria."
  },
  {
    "type": "layers",
    "subtitle": "Ownership and versioning apply across every layer.",
    "sections": [
      {
        "label": "Foundation",
        "items": [
          "Tokens, component definitions, rules and language"
        ]
      },
      {
        "label": "Reusable assets",
        "items": [
          "Figma and React components",
          "Patterns and templates"
        ]
      },
      {
        "label": "Guidance and review",
        "items": [
          "Documentation and Storybook examples",
          "Validation and human review"
        ]
      }
    ],
    "footer": "AI tools: readable instructions and an optional Model Context Protocol server",
    "notes": "An MCP server is a way for AI tools to retrieve approved information and use supported tools. These assets do not need to live in one file or database.",
    "flow": [
      "Foundation",
      "Assets",
      "AI access",
      "Human review"
    ],
    "id": "slide-05",
    "title": "Show how the system fits together",
    "source": "Show how the system fits together\n\nPrompt: Draw a simple system map. At the foundation: tokens, component definitions, rules and language. Above: Figma components, React components, patterns and templates. Alongside: documentation and Storybook examples. Connect AI tools through readable instructions and an optional Model Context Protocol server, labeled “a way for AI tools to retrieve approved information and use supported tools.” Finish with validation and human review. Show ownership and versioning across all layers. Do not suggest every asset belongs in one file or database."
  },
  {
    "type": "categories",
    "subtitle": "A rule states what to do, when it applies and how to check it.",
    "sections": [
      {
        "label": "Illustrative rule card",
        "items": [
          "Guidance, rationale and example",
          "Exceptions, source, owner, version and approval status"
        ]
      },
      {
        "label": "Coverage",
        "items": [
          "Usage, accessibility and interaction",
          "Writing and formatting"
        ]
      },
      {
        "label": "Proposed outputs",
        "items": [
          "Prioritized inventory and consistent requirement levels",
          "Review workflow and component and pattern links"
        ]
      }
    ],
    "footer": "Value · fewer conflicting instructions and clearer reviews",
    "notes": "Use required, recommended and optional wording consistently. Writing standards are separate from translation infrastructure.",
    "id": "slide-06",
    "title": "Turn guidance into clear, reviewable rules",
    "source": "Turn guidance into clear, reviewable rules\n\nPrompt: Explain: “A rule states what to do, when it applies and how to check it.” Show an illustrative rule card containing guidance, rationale, example, exceptions, source, owner, version and approval status. Cover usage, accessibility, interaction, writing and formatting. Proposed outputs: prioritized rule inventory, consistent required/recommended/optional wording, review workflow and links to components and patterns. Value: fewer conflicting instructions and clearer review decisions. Distinguish writing standards from translation infrastructure."
  },
  {
    "type": "categories",
    "subtitle": "One example shows how the levels build on each other.",
    "sections": [
      {
        "label": "Component",
        "items": [
          "An input"
        ]
      },
      {
        "label": "Pattern",
        "items": [
          "A validated form"
        ]
      },
      {
        "label": "Template",
        "items": [
          "A reusable application-page structure"
        ]
      }
    ],
    "footer": "Proposed pilot · two reviewed patterns or templates with examples, usage rules and component links",
    "notes": "Candidate areas include search and results, forms, data tables, maps and internal workflows. These are starting points, not a promise of a comprehensive first-phase library. People and agents can start from established structures.",
    "id": "slide-07",
    "title": "Patterns and templates reduce repeated design work",
    "source": "Patterns and templates reduce repeated design work\n\nPrompt: Explain three levels using one coherent example: component = an input; pattern = a validated form; template = a reusable application-page structure. Include candidate areas such as search/results, forms, data tables, maps and internal workflows. Propose two reviewed pilot patterns/templates with examples, usage rules and component links. Value: people and agents start from an established structure instead of inventing every screen. Do not promise a comprehensive template library in the first phase."
  },
  {
    "type": "compare",
    "subtitle": "Align selected Figma components and their coded equivalents.",
    "sections": [
      {
        "label": "Tokens",
        "items": [
          "Named values for color, spacing and typography",
          "Review themes, responsive behavior, translation and text expansion"
        ]
      },
      {
        "label": "Component contract",
        "items": [
          "An agreed description of properties, states, behavior and constraints",
          "Map Figma and code; prioritize pilot-critical gaps"
        ]
      }
    ],
    "footer": "Proposed outputs · inventory, property/state mapping, prioritized cleanup and gaps",
    "notes": "Broad Figma best-practices work is lower priority than alignment required for the pilot.",
    "id": "slide-08",
    "title": "Align Figma, tokens and component definitions",
    "source": "Align Figma, tokens and component definitions\n\nPrompt: Explain tokens as named design values such as color, spacing and typography. Explain a component contract as an agreed description of properties, states, behavior and constraints. Show how selected Figma components and their coded equivalents should follow that agreement. Outputs: pilot inventory, property/state mapping, prioritized cleanup and identified gaps. Include questions about themes, responsive behavior, translation and text expansion. Note that broad Figma best-practices work is lower priority than pilot-critical alignment."
  },
  {
    "type": "process",
    "subtitle": "Inspect the implementation applications actually use.",
    "sections": [
      {
        "label": "React library",
        "items": [
          "Reusable coded building blocks used in applications"
        ]
      },
      {
        "label": "Storybook",
        "items": [
          "An interactive place to inspect components, states and examples and support testing"
        ]
      }
    ],
    "footer": "Dependencies · repository access, engineering participation and supported-version decisions",
    "notes": "A full new library is outside the initial estimate.",
    "flow": [
      "Evaluate code",
      "Select components",
      "Fix pilot gaps",
      "Document and test"
    ],
    "id": "slide-09",
    "title": "Reuse code and make behavior visible",
    "source": "Reuse code and make behavior visible\n\nPrompt: Use two connected panels. “React library” means reusable coded building blocks used in applications. “Storybook” means an interactive place to inspect components, states and examples and support testing. Show the sequence: evaluate existing code → select reusable components → fix pilot-critical gaps → document examples and tests. Value: designers and developers can inspect the implementation that applications actually use. Dependencies: repository access, engineering participation and supported-version decisions. A full new library is outside this initial estimate."
  },
  {
    "type": "categories",
    "subtitle": "Choose the right support for each step of the workflow.",
    "sections": [
      {
        "label": "design.md",
        "items": [
          "Readable instructions for using the system"
        ]
      },
      {
        "label": "MCP server",
        "items": [
          "Supported access to current information and approved tools"
        ]
      },
      {
        "label": "Harness",
        "items": [
          "Supplies context, runs checks and manages review"
        ]
      }
    ],
    "footer": "Approved tools only · Figma Make requires approval",
    "notes": "Request → retrieve → propose → validate → review. None replaces good components, authoritative rules or human accountability. Implement MCP only if it adds value beyond simpler approved access.",
    "flow": [
      "Request",
      "Retrieve",
      "Propose",
      "Validate",
      "Review"
    ],
    "id": "slide-10",
    "title": "Instructions, access and checks have different jobs",
    "source": "Instructions, access and checks have different jobs\n\nPrompt: Create three cards. “design.md” provides readable instructions for using the system. “MCP server” provides supported access to current system information and approved tools. “Harness” is the surrounding workflow that supplies context, runs checks and manages review before changes are accepted. Illustrate request → retrieve → propose → validate → review. Explain that none replaces good components, authoritative rules or human accountability. Note: use approved tools only; Figma Make currently requires approval. Implement MCP only where it adds value beyond simpler approved access."
  },
  {
    "type": "categories",
    "subtitle": "Evaluate an existing approved platform first.",
    "sections": [
      {
        "label": "Minimum useful hub",
        "items": [
          "How-tos, rules, patterns, examples and owners",
          "Contribution guidance, decisions, limitations and release notes"
        ]
      },
      {
        "label": "Dependencies",
        "items": [
          "Search and current approved content",
          "Hosting, permissions and maintenance"
        ]
      },
      {
        "label": "Optional expansion",
        "items": [
          "Advanced review tooling, AI search and relationship canvases",
          "Add custom tooling only for a justified gap"
        ]
      }
    ],
    "footer": "No public deployment is assumed.",
    "notes": "Michael warned that setting up a proper site could be challenging. Do not assume public deployment of sce.a1design.app.",
    "id": "slide-11",
    "title": "Use an approved documentation home",
    "source": "Use an approved documentation home\n\nPrompt: Show the minimum useful hub: how-tos, rules, patterns, examples, owners, contribution guidance, decisions, limitations and release notes. Include search and a way to find current approved content. Show a decision path: evaluate an existing approved platform first; add custom tooling only where the gap and value justify it. Highlight Michael’s warning that setting up a proper site could be challenging. Treat hosting, permissions and maintenance as dependencies. Do not assume public deployment of sce.a1design.app. Put advanced review tooling, AI search and relationship canvases in an optional expansion area."
  },
  {
    "type": "process",
    "subtitle": "Research and testing run throughout delivery.",
    "sections": [
      {
        "label": "Research",
        "items": [
          "Designers, developers and product teams"
        ]
      },
      {
        "label": "Technical validation",
        "items": [
          "Behavior, accessibility and rules"
        ]
      },
      {
        "label": "Workflow testing",
        "items": [
          "Representative users and reviewer feedback"
        ]
      }
    ],
    "footer": "Agree success measures during discovery · distinguish measurements from estimates",
    "notes": "Proposed evidence includes task observations, recurring failures, manual corrections, rule violations and reviewer feedback. Do not invent improvement percentages or use lines of code as a success measure.",
    "flow": [
      "Baseline",
      "Pilot",
      "Repeat"
    ],
    "id": "slide-12",
    "title": "Research and testing are part of delivery",
    "source": "Research and testing are part of delivery\n\nPrompt: Show three activities running throughout the plan: research with designers, developers and product teams; technical validation of behavior, accessibility and rules; workflow testing with representative users. Use a baseline → pilot → repeat diagram. Proposed evidence: task observations, recurring failures, manual corrections, rule violations and reviewer feedback. Agree success measures during discovery. Clearly distinguish measured results from estimates. Do not invent improvement percentages or treat lines of code as success."
  },
  {
    "type": "phase",
    "subtitle": "Proposed window: November 3–6 · lead effort: approximately 3 days",
    "sections": [
      {
        "label": "Activities",
        "items": [
          "Clarify prototype versus production expectations",
          "Identify approvers and owners; confirm access and hosting",
          "Inventory assets and gaps; select a candidate pilot"
        ]
      },
      {
        "label": "Output and gate",
        "items": [
          "Plan: each element, value, effort, dependencies and deliverables",
          "Decision gate: approve discovery and pilot direction"
        ]
      }
    ],
    "footer": "November 6 is a planning milestone, not a completed-system deadline.",
    "notes": "Friday’s plan should state what each element does, the value it offers, rough effort, dependencies and expected deliverables.",
    "id": "slide-13",
    "title": "Phase 1: agree the direction and publish the plan",
    "source": "Phase 1: agree the direction and publish the plan\n\nProposed window: November 3–6. Lead effort: approximately 3 days.\n\nPrompt: Show five activities: clarify prototype/production expectations; identify approvers and owners; confirm access and hosting constraints; inventory known assets and gaps; select a candidate pilot. Output: Friday’s plan describing each element, what it does, its value, rough effort, dependencies and expected deliverables. Decision gate: approve the discovery and pilot direction. Make explicit that November 6 is the planning milestone, not a completed-system deadline."
  },
  {
    "type": "phase",
    "subtitle": "Proposed window: November 9–20 · lead effort: 4–5 days",
    "sections": [
      {
        "label": "Discovery outputs",
        "items": [
          "Current-state and source-of-truth map",
          "Designer, developer and product conversations",
          "Prioritized rules and content questions"
        ]
      },
      {
        "label": "Pilot foundations",
        "items": [
          "Component inventory and acceptance criteria",
          "Initial governance and ownership model",
          "Gate: confirm workflow, supported tools and reusable assets"
        ]
      }
    ],
    "footer": "Limited implementation overlap follows the relevant decisions.",
    "notes": "The two-week window includes scheduling and access delays; it is not ten uninterrupted days of lead effort. The 4–5 days are spread around stakeholder sessions.",
    "id": "slide-14",
    "title": "Phase 2: establish the pilot foundations",
    "source": "Phase 2: establish the pilot foundations\n\nProposed window: November 9–20. Lead effort: 4–5 days, spread around stakeholder sessions.\n\nPrompt: Present outputs: current-state/source-of-truth map; findings from designer, developer and product conversations; prioritized rules and content questions; pilot component inventory; acceptance criteria; initial governance and ownership model. Gate: confirm workflow, supported tools and reusable assets before deeper implementation. Show limited overlap with implementation only after the relevant decisions are resolved. Explain that a two-week window includes scheduling and access delays, not ten uninterrupted days of lead effort."
  },
  {
    "type": "phase",
    "subtitle": "Proposed window: November 16–December 4 · lead effort: 8–10 days",
    "sections": [
      {
        "label": "Build sequence",
        "items": [
          "Align pilot rules and component definitions; reuse Figma and React assets",
          "Resolve critical gaps and create chosen patterns",
          "Show examples in Storybook or an approved equivalent"
        ]
      },
      {
        "label": "Integration and output",
        "items": [
          "Connect instructions and a narrow MCP/harness route if justified",
          "Document one end-to-end pilot ready for evaluation"
        ]
      }
    ],
    "footer": "Dependencies · engineering availability, hosting approval and Thanksgiving week",
    "notes": "This does not promise a new full library, documentation platform and enterprise MCP simultaneously.",
    "id": "slide-15",
    "title": "Phase 3: connect a minimum working system",
    "source": "Phase 3: connect a minimum working system\n\nProposed window: November 16–December 4. Lead effort: 8–10 days.\n\nPrompt: Show the build sequence: align pilot rules and component definitions; reuse selected Figma/React assets; resolve critical gaps; create the chosen patterns; expose examples in Storybook or an approved equivalent; connect agent instructions and a narrow MCP/harness route if justified; document the workflow. Output: one end-to-end pilot ready for evaluation. Mark engineering availability, hosting approval and Thanksgiving-week availability as dependencies. This is not a promise to build a new full library, documentation platform and enterprise MCP simultaneously."
  },
  {
    "type": "phase",
    "subtitle": "Proposed window: December 7–18 · lead effort: 6–7 days",
    "sections": [
      {
        "label": "Evaluation",
        "items": [
          "User evaluation and repeated generation tests",
          "Accessibility and implementation review",
          "High-impact fixes and documented limitations"
        ]
      },
      {
        "label": "Readiness recommendation",
        "items": [
          "Demonstration only",
          "Controlled pilot",
          "Ready for a separate production review"
        ]
      }
    ],
    "footer": "Output · evidence summary, prioritized corrections and readiness recommendation",
    "notes": "A successful demonstration is not proof of production readiness. Production approval remains with the appropriate SCE owners.",
    "id": "slide-16",
    "title": "Phase 4: test, improve and assess readiness",
    "source": "Phase 4: test, improve and assess readiness\n\nProposed window: December 7–18. Lead effort: 6–7 days.\n\nPrompt: Show user evaluation, repeated generation tests, accessibility/implementation review, high-impact fixes and documentation of remaining limitations. Output: evidence summary, prioritized corrections and readiness recommendation. Display three possible classifications: demonstration only, controlled pilot, or ready for a separate production review. State that production approval remains with the appropriate SCE owners. Avoid treating a successful demo as proof of production readiness."
  },
  {
    "type": "phase",
    "subtitle": "Proposed window: December 21–30 · lead effort: 3–4 days, subject to availability",
    "sections": [
      {
        "label": "Handover package",
        "items": [
          "Operating guidance and contribution/review process",
          "Ownership recommendations and versioned rules/examples",
          "Walkthrough, training, evidence and unresolved risks"
        ]
      },
      {
        "label": "Later-phase backlog",
        "items": [
          "More components and templates; broader production rollout",
          "iOS or React Native, Power BI, PowerPoint and charts"
        ]
      }
    ],
    "footer": "Documentation begins earlier; critical approvals must not depend on holiday-week availability.",
    "notes": "Later-platform work requires separate discovery and estimates.",
    "id": "slide-17",
    "title": "Phase 5: hand over and define the next phase",
    "source": "Phase 5: hand over and define the next phase\n\nProposed window: December 21–30. Lead effort: 3–4 days, subject to availability.\n\nPrompt: Show the handover package: operating guidance, contribution/review process, ownership recommendations, versioned rules and examples, walkthrough/training materials, evidence summary and unresolved risks. Add a later-phase backlog: additional components/templates, broader production rollout, iOS or React Native, Power BI and non-web outputs such as PowerPoint and charts. State that documentation begins earlier and critical approvals should not depend on holiday-week availability. Later-platform work requires separate discovery and estimates."
  },
  {
    "type": "timeline",
    "subtitle": "Proposed dates and preliminary effort; re-estimate after discovery.",
    "sections": [
      {
        "label": "Nov. 3–6",
        "items": [
          "Planning"
        ]
      },
      {
        "label": "Nov. 9–20",
        "items": [
          "Research and foundations"
        ]
      },
      {
        "label": "Nov. 16–Dec. 4",
        "items": [
          "Connected pilot"
        ]
      },
      {
        "label": "Dec. 7–18",
        "items": [
          "Validation"
        ]
      },
      {
        "label": "Dec. 21–30",
        "items": [
          "Handover"
        ]
      }
    ],
    "footer": "24–29 hands-on lead days + 4–5 coordination days · approximately 224–272 hours",
    "notes": "Overlap does not imply one person is full-time on multiple streams. Remaining capacity must cover holidays, availability, technical unknowns and contingency. Do not count Jake or engineering capacity until confirmed. Decisions: target and pilot; approvers and participation; approved tools, access and documentation home; and what to defer if scope or constraints change.",
    "decisions": [
      "Target and pilot",
      "Approvers and participation",
      "Tools, access and documentation home",
      "What to defer"
    ],
    "id": "slide-18",
    "title": "Approve priorities, capacity and decision gates",
    "source": "Approve priorities, capacity and decision gates\n\nPrompt: Create a compact timeline with five rows: November 3–6 planning; November 9–20 research/foundations; November 16–December 4 connected pilot; December 7–18 validation; December 21–30 handover. Show overlap without implying one person works full-time on multiple streams. Include preliminary effort: 24–29 hands-on lead days plus 4–5 days for coordination, reviews and reporting, totaling approximately 224–272 hours. Explain that remaining calendar capacity must accommodate holidays, availability, technical unknowns and contingency. Re-estimate after discovery; do not count Jake or engineering capacity until confirmed. Close with four decisions: target and pilot; approvers and participation; approved tools/access/documentation home; what to defer if scope or constraints change."
  }
];
// Section openers and the effort comparison use the same proposed plan; they
// do not claim approvals, results or measured improvements.
const discover = {
  id: "intro-discovery", type: "ramp", tone: "warm", title: "Discover and align",
  subtitle: "Part 1 · Proposed direction", sections: [], footer: "",
  notes: "Discovery is underway. Confirm assets, target, access and ownership before deciding the pilot.",
  source: "Section opener for the discovery and alignment material in slides 2–12.",
};
const build = {
  id: "intro-delivery", type: "ramp", tone: "cool", title: "Build and validate",
  subtitle: "Part 2 · Proposed delivery", sections: [], footer: "",
  notes: "The following phases and estimates are proposed and depend on the relevant decisions, approvals and availability.",
  source: "Section opener for the proposed phases in slides 13–17.",
};
const evidence = {
  id: "intro-evidence", type: "statement", title: "Evidence before readiness",
  subtitle: "Research and validation", sections: [], footer: "Baseline · pilot · repeat",
  notes: "Agree measures during discovery. A successful demonstration is not proof of production readiness, and production approval stays with SCE owners.",
  source: "Section opener based on the research and testing brief and the readiness qualification in slides 12 and 16.",
};
const effort = {
  id: "effort-comparison", type: "gantt", title: "Proposed timeline and effort",
  subtitle: "Phase windows overlap · lead effort is preliminary", footer: "Proposed windows · dates and effort will be re-estimated after discovery.",
  chartStart: "2026-11-02", chartEnd: "2027-01-04",
  tasks: [
    { label: "Planning", start: "2026-11-03", end: "2026-11-06", range: "Nov. 3–6 · ~3 days" },
    { label: "Foundations", start: "2026-11-09", end: "2026-11-20", range: "Nov. 9–20 · 4–5 days" },
    { label: "Pilot", start: "2026-11-16", end: "2026-12-04", range: "Nov. 16–Dec. 4 · 8–10 days" },
    { label: "Validation", start: "2026-12-07", end: "2026-12-18", range: "Dec. 7–18 · 6–7 days" },
    { label: "Handover", start: "2026-12-21", end: "2026-12-30", range: "Dec. 21–30 · 3–4 days" },
  ],
  sections: [
    { label: "Planning", items: ["November 3–6 · approximately 3 lead days"] },
    { label: "Foundations", items: ["November 9–20 · 4–5 lead days"] },
    { label: "Pilot", items: ["November 16–December 4 · 8–10 lead days"] },
    { label: "Validation", items: ["December 7–18 · 6–7 lead days"] },
    { label: "Handover", items: ["December 21–30 · 3–4 lead days, subject to availability"] },
  ],
  notes: "Bars represent proposed calendar windows, not uninterrupted work. Foundations and the pilot overlap only after relevant decisions. The estimates exclude the additional 4–5 days for coordination, reviews and reporting. Re-estimate after discovery and do not assume unconfirmed engineering capacity. Handover depends on holiday-week availability.",
  source: planSlides.filter(slide => ["slide-13", "slide-14", "slide-15", "slide-16", "slide-17", "slide-18"].includes(slide.id)).map(slide => slide.source).join("\n\n"),
};
export const planningSlides = planSlides.flatMap(slide => [
  ...(slide.id === "slide-02" ? [discover] : []),
  ...(slide.id === "slide-12" ? [evidence] : []),
  ...(slide.id === "slide-13" ? [build] : []),
  ...(slide.id === "slide-18" ? [effort] : []),
  slide.id === "slide-07" ? { ...slide, type: "collection" } : slide,
]);
export const planningInstructions = "Shared instructions for every slide\n\nCreate a private, professional SCE planning presentation. Use plain language, sentence-case headings, accessible contrast and simple diagrams. Explain technical terms. Give each slide one main message. Label scope, dates and effort as proposed. Do not invent approvals, results or audit scores. Separate existing assets, proposed work and unresolved decisions. Do not assume Figma Make approval or public hosting. Use speaker notes for qualifications.";
