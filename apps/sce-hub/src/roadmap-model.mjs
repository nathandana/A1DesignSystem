// Planning assumptions supplied in the project brief. None is an observed result.
const definitions = [
  {
    id: "discovery",
    name: "Discovery, research & technical assessment",
    start: 1,
    end: 4,
    min: 25,
    max: 45,
    objective:
      "Understand the current design system, workflows, technical infrastructure and user needs.",
    deliverables: [
      "Stakeholder interviews",
      "Designer workflow research",
      "Developer workflow research",
      "Product team interviews",
      "AI/vibe-coding workflow observations",
      "React code evaluation",
      "Figma component and library audit",
      "Existing token architecture review",
      "Current documentation assessment",
      "Component inventory and parity analysis",
      "Baseline AI-generation tests",
      "Infrastructure and access requirements",
      "Repository and hosting access",
      "Cross-team coordination",
      "Prioritized findings and recommendations",
    ],
    outputs: [
      "Research findings report",
      "Technical assessment report",
      "AI-readiness baseline",
      "Component inventory",
      "Risk and dependency register",
      "Prioritized implementation backlog",
    ],
  },
  {
    id: "foundations",
    name: "Foundations, contracts & governance",
    start: 3,
    end: 8,
    min: 40,
    max: 70,
    objective:
      "Establish a structured architecture that people and AI agents can reliably consume.",
    deliverables: [
      "Component contract architecture",
      "Component property and variant schemas",
      "Component-to-Figma mapping",
      "Token architecture",
      "Rules taxonomy and rule schema",
      "Versioned rules registry",
      "Rules management and governance",
      "Rule ownership and approval workflows",
      "Responsive layout standards",
      "Accessibility requirements",
      "Figma component construction guidelines",
      "Agent instruction architecture",
      "design.md strategy",
      "Cross-format rule architecture",
    ],
    outputs: [
      "Component contract specification",
      "Rules registry MVP",
      "Token architecture",
      "Figma construction standards",
      "Agent instruction specifications",
      "Governance model",
    ],
  },
  {
    id: "components",
    name: "Component library modernization",
    start: 5,
    end: 14,
    min: 65,
    max: 115,
    objective:
      "Improve and expand the production assets used by designers, developers and AI agents.",
    deliverables: [
      "Figma component cleanup",
      "Figma naming and variant alignment",
      "Component property standardization",
      "Figma variable and token alignment",
      "Additional Figma components",
      "Additional Figma patterns",
      "React component library remediation",
      "Additional React components",
      "React package improvements",
      "Storybook setup and configuration",
      "Storybook component stories",
      "Interactive component previews",
      "Component accessibility testing",
      "Design/code parity reporting",
      "Reusable composition patterns",
      "Golden reference implementations",
    ],
    outputs: [
      "Improved Figma library",
      "Expanded React library",
      "Functional Storybook environment",
      "Component parity matrix",
      "Pattern library",
      "Component validation reports",
    ],
  },
  {
    id: "integration",
    name: "AI integration & developer experience",
    start: 6,
    end: 16,
    min: 50,
    max: 90,
    objective:
      "Enable AI agents to discover, use and validate design-system assets.",
    deliverables: [
      "MCP server",
      "Component discovery tools",
      "Token and rules retrieval",
      "AI agent harness",
      "Agent configuration",
      "Context management",
      "Agent tool orchestration",
      "Rules enforcement",
      "Automated validation",
      "Error reporting and repair workflows",
      "Figma Make optimization",
      "Figma Make testing",
      "design.md implementation",
      "Documentation website",
      "AI-readable component documentation",
      "Developer starter projects",
      "Golden example applications",
      "AI generation evaluation framework",
    ],
    outputs: [
      "Working MCP integration",
      "Operational agent harness",
      "Figma Make configuration",
      "Documentation portal",
      "Reference applications",
      "Automated compliance checks",
    ],
  },
  {
    id: "platforms",
    name: "Cross-platform expansion",
    start: 10,
    end: 20,
    min: 45,
    max: 100,
    objective: "Extend design-system standards beyond React web applications.",
    deliverables: [
      "React Native feasibility assessment",
      "Native iOS compatibility evaluation",
      "React Native component MVP",
      "Shared cross-platform token strategy",
      "Power BI compatibility assessment",
      "Power BI theme integration",
      "Power BI visualization standards",
      "Power BI report templates",
      "PowerPoint design guidance",
      "Chart and graph standards",
      "Cross-format design.md rules",
      "AI-generated presentation testing",
      "AI-generated chart testing",
      "Non-web accessibility validation",
    ],
    outputs: [
      "Mobile component prototype",
      "Power BI compatibility report",
      "Power BI theme and examples",
      "Cross-format design guidance",
      "Non-web AI-generation evaluation results",
    ],
  },
  {
    id: "validation",
    name: "Validation, adoption & handoff",
    start: 3,
    end: 24,
    min: 40,
    max: 70,
    objective:
      "Validate with actual users, measure improvements and establish sustainable ownership.",
    deliverables: [
      "Designer usability testing",
      "Developer usability testing",
      "Product stakeholder reviews",
      "AI-generation benchmarking",
      "Component API testing",
      "Figma Make validation",
      "MCP and harness integration testing",
      "Accessibility testing",
      "Automated regression testing",
      "Documentation usability testing",
      "Power BI and mobile validation",
      "Cross-format design-rule testing",
      "Quality and compliance scorecards",
      "Training materials",
      "Governance handoff",
      "Maintenance procedures",
      "Future roadmap",
    ],
    outputs: [
      "Validation reports",
      "Before-and-after quality comparisons",
      "Adoption metrics",
      "Training materials",
      "Final readiness assessment",
      "Ongoing governance roadmap",
    ],
  },
];

export const phases = definitions.map(({ deliverables, ...phase }) => ({
  ...phase,
  deliverableIds: deliverables.map((_, i) => `${phase.id}-${i + 1}`),
}));
function taskGuidance(title, phase) {
  const subject = title.toLowerCase();
  const detail = /interview|research|observation/.test(subject)
    ? "Define participant groups, recruitment, questions and consent; synthesize observations and link findings to the affected work."
    : /testing|validation|benchmark|evaluation/.test(subject)
      ? "Agree on the method, representative participants and acceptance criteria; record findings, defects, remediation and retest evidence."
      : /figma/.test(subject)
        ? "Review existing design assets and component behavior, align properties and variants with the agreed contracts, and document remaining gaps."
        : /token|theme/.test(subject)
          ? "Review token ownership, naming and platform mappings, then validate the proposed structure against the design and implementation assets."
          : /rule|governance|contract|schema/.test(subject)
            ? "Define the structured contract, ownership and review process, including machine-readable requirements and validation examples."
            : /mcp|agent|harness|ai|generation/.test(subject)
              ? "Define the integration and discovery contract, evaluate the workflow against agreed examples, and record limitations and repair guidance."
              : /mobile|native|power bi|powerpoint|cross-platform|cross-format/.test(
                    subject,
                  )
                ? "Assess the target platform, map shared design decisions and accessibility needs, and document feasibility and validation evidence."
                : "Clarify scope and dependencies, prepare the relevant deliverable, and review it with stakeholders against agreed acceptance criteria.";
  return `${title}. ${detail} This supports ${phase.name.toLowerCase()}: ${phase.objective}`;
}
export const tasks = definitions.flatMap((phase) =>
  phase.deliverables.map((title, i) => ({
    id: `${phase.id}-${i + 1}`,
    phaseId: phase.id,
    title,
    description: taskGuidance(title, phase),
    start: phase.start,
    end: phase.end,
    status: "Not reported",
    scope: "In scope",
    priority: "Not set",
    owner: "",
    effort: null,
    actualEffort: null,
    actualStart: "",
    actualEnd: "",
    progress: null,
    acceptance:
      "Proposed: document the output, link supporting evidence, and review it with the relevant stakeholders. Approval criteria remain to be agreed.",
    research: "Research requirements to be confirmed.",
    testing: "Validation method and participants to be confirmed.",
    notes: "",
    validationPurpose: "",
    validationMethod: "",
    participantType: "",
    participantCount: null,
    findings: "",
    defects: "",
    remediation: "",
    retestStatus: "Not reported",
    baselineScore: null,
    improvedScore: null,
    scheduleConfirmed: false,
  })),
);

// The brief specifies relationships but does not establish task durations or approved dates.
const dependencyTitles = [
  ["React code evaluation", "React component library remediation"],
  [
    "Component inventory and parity analysis",
    "Component contract architecture",
  ],
  ["Component contract architecture", "Agent instruction architecture"],
  ["Component contract architecture", "MCP server"],
  ["Rules taxonomy and rule schema", "Versioned rules registry"],
  ["Versioned rules registry", "Rules enforcement"],
  ["Token architecture", "Figma variable and token alignment"],
  ["Token architecture", "React component library remediation"],
  ["React component library remediation", "Storybook setup and configuration"],
  ["React component library remediation", "Golden example applications"],
  ["Figma component construction guidelines", "Figma Make optimization"],
  ["MCP server", "AI agent harness"],
  ["Versioned rules registry", "AI agent harness"],
  ["Additional React components", "AI agent harness"],
  ["Shared cross-platform token strategy", "React Native component MVP"],
  ["Shared cross-platform token strategy", "Power BI theme integration"],
  ["Golden example applications", "Developer usability testing"],
  ["Developer usability testing", "Automated regression testing"],
];
const idFor = (title) => tasks.find((task) => task.title === title)?.id;
export const dependencies = dependencyTitles.map(([from, to], i) => ({
  id: `dependency-${i + 1}`,
  from: idFor(from),
  to: idFor(to),
}));
/** @type {Array<[number, string, string, string[], string]>} */
const milestoneDefinitions = [
  [
    4,
    "Discovery and baseline complete",
    "discovery",
    [
      "Component inventory and parity analysis",
      "Baseline AI-generation tests",
      "Prioritized findings and recommendations",
    ],
    "Proposed: document and review the inventory, baseline, findings and risks.",
  ],
  [
    6,
    "Initial AI-generation proof of concept",
    "integration",
    ["AI generation evaluation framework", "Component discovery tools"],
    "Proposed: demonstrate an AI-generated example and record its evaluation.",
  ],
  [
    8,
    "Contracts and rules foundation established",
    "foundations",
    [
      "Component contract architecture",
      "Versioned rules registry",
      "Token architecture",
    ],
    "Proposed: review the initial contracts, token architecture and rules registry.",
  ],
  [
    12,
    "MCP, harness, Storybook and documentation integrated",
    "integration",
    [
      "MCP server",
      "AI agent harness",
      "Storybook setup and configuration",
      "Documentation website",
    ],
    "Proposed: demonstrate discovery and documentation alongside the component environment.",
  ],
  [
    16,
    "Operational web pilot",
    "integration",
    ["Golden example applications", "Automated validation"],
    "Proposed: exercise the web pilot and record validation evidence.",
  ],
  [
    20,
    "Mobile and Power BI prototypes",
    "platforms",
    ["React Native component MVP", "Power BI theme integration"],
    "Proposed: demonstrate both platform prototypes and document their limitations.",
  ],
  [
    24,
    "Cross-platform validation and handoff",
    "validation",
    [
      "Power BI and mobile validation",
      "Governance handoff",
      "Maintenance procedures",
    ],
    "Proposed: review cross-platform validation evidence and ownership materials.",
  ],
];
export const milestones = milestoneDefinitions.map(
  ([week, title, phaseId, required, acceptance], i) => ({
    id: `milestone-${i + 1}`,
    week,
    title,
    phaseId,
    status: "Not reported",
    owner: "",
    progress: null,
    acceptance,
    blockers: "Not assessed",
    requiredIds: required.map(idFor).filter(Boolean),
  }),
);

export const research = [
  ["Stakeholder interviews", "Stakeholders", "Stakeholder interviews"],
  ["Designer interviews", "Designers", "Designer workflow research"],
  ["Developer interviews", "Developers", "Developer workflow research"],
  ["Product team interviews", "Product teams", "Product team interviews"],
  [
    "AI-assisted workflow observations",
    "Designers and developers",
    "AI/vibe-coding workflow observations",
  ],
  [
    "Research synthesis",
    "Research team",
    "Prioritized findings and recommendations",
  ],
  [
    "Findings and recommendations",
    "Stakeholders",
    "Prioritized findings and recommendations",
  ],
  [
    "Research follow-ups",
    "Participants",
    "Prioritized findings and recommendations",
  ],
].map(([title, participants, related], i) => ({
  id: `research-${i + 1}`,
  title,
  participants,
  phaseId: "discovery",
  recruitment: "Not reported",
  count: null,
  status: "Not reported",
  findings: "",
  start: 1,
  end: 4,
  relatedIds: [idFor(related)].filter(Boolean),
}));
export const risks = [
  {
    id: "risk-access",
    title: "Repository, hosting and Figma access",
    detail: "Access needs and timing require confirmation.",
  },
  {
    id: "risk-capacity",
    title: "Contributor capacity",
    detail:
      "Availability and allocation across parallel phases are not yet confirmed.",
  },
  {
    id: "risk-validation",
    title: "Recruitment and validation",
    detail: "Participant recruitment and acceptance criteria need agreement.",
  },
  {
    id: "risk-parity",
    title: "Design and code parity",
    detail: "Inventory findings may change the scope and sequence.",
  },
];
export const defaultScenario = {
  contributors: 3,
  daysPerWeek: 5,
  startDate: "",
  shiftWeeks: 0,
  durationScale: 100,
  researchPercent: 20,
  testingPercent: 20,
  excludedPhases: [],
  dependenciesConfirmed: false,
};
export const project = {
  id: "sce-ai-readiness",
  title: "AI-readiness roadmap",
  status: "Not reported",
  approval: "Not reported",
  startDate: "2026-11-02", // Assumed planning start; adjust when confirmed.
};
export const workstreams = phases.map((phase) => ({
  id: `workstream-${phase.id}`,
  phaseId: phase.id,
  title: phase.name,
}));
export const resources = []; // No individuals or allocations have been approved.
export const findings = [];
export const statusUpdates = [];
export const validations = tasks.map((task) => ({
  id: `validation-${task.id}`,
  taskId: task.id,
  method: null,
  participantType: null,
  participantCount: null,
  findings: [],
  defects: [],
  remediation: null,
  retestStatus: "Not reported",
}));

export function effectiveTasks(edits = {}) {
  return tasks.map((task) => ({ ...task, ...edits[task.id] }));
}
export function phaseWindow(phase, scenario) {
  const start = Math.max(
    1,
    phase.start + Math.trunc(Number(scenario.shiftWeeks || 0)),
  );
  const length = Math.max(
    1,
    Math.ceil(
      ((phase.end - phase.start + 1) * Number(scenario.durationScale || 100)) /
        100,
    ),
  );
  return { start, end: start + length - 1 };
}
export function taskWindow(task, scenario) {
  const start = Math.max(
    1,
    Number(task.start) + Math.trunc(Number(scenario.shiftWeeks || 0)),
  );
  const duration = Math.max(
    1,
    Math.ceil(
      ((Number(task.end) - Number(task.start) + 1) *
        Number(scenario.durationScale || 100)) /
        100,
    ),
  );
  return { start, end: start + duration - 1 };
}
export function scheduledPhaseWindow(phase, scenario, items) {
  const windows = items
    .filter((task) => task.phaseId === phase.id && task.scope !== "Dropped")
    .map((task) => taskWindow(task, scenario));
  return windows.length
    ? {
        start: Math.min(...windows.map((w) => w.start)),
        end: Math.max(...windows.map((w) => w.end)),
      }
    : phaseWindow(phase, scenario);
}
// Initial phase ranges are allocated evenly to their original deliverables. An
// explicit task estimate replaces that task's share rather than being added to it.
export function taskEffortRange(task) {
  const phase = phases.find((item) => item.id === task.phaseId);
  if (!phase) return { min: 0, max: 0 };
  if (task.effort !== null && task.effort !== undefined && task.effort !== "") {
    const value = Number(task.effort);
    if (Number.isFinite(value) && value >= 0) return { min: value, max: value };
  }
  return {
    min: phase.min / phase.deliverableIds.length,
    max: phase.max / phase.deliverableIds.length,
  };
}
export function scopeSummary(scenario, items = tasks) {
  const result = {
    min: 0,
    max: 0,
    handedOffMin: 0,
    handedOffMax: 0,
    inScope: 0,
    handedOff: 0,
    dropped: 0,
  };
  for (const task of items) {
    if (scenario.excludedPhases.includes(task.phaseId)) continue;
    if (task.scope === "Dropped") {
      result.dropped += 1;
      continue;
    }
    const estimate = taskEffortRange(task);
    if (task.scope === "Handed off") {
      result.handedOff += 1;
      result.handedOffMin += estimate.min;
      result.handedOffMax += estimate.max;
    } else {
      result.inScope += 1;
      result.min += estimate.min;
      result.max += estimate.max;
    }
  }
  for (const key of ["min", "max", "handedOffMin", "handedOffMax"])
    result[key] = Math.round(result[key] * 10) / 10;
  return result;
}
export function scenarioIsValid(scenario) {
  const ranges = {
    contributors: [1, 50],
    daysPerWeek: [1, 5],
    shiftWeeks: [0, 52],
    durationScale: [25, 300],
    researchPercent: [0, 100],
    testingPercent: [0, 100],
  };
  return (
    Object.entries(ranges).every(
      ([key, [min, max]]) =>
        scenario[key] !== "" &&
        Number.isFinite(Number(scenario[key])) &&
        Number(scenario[key]) >= min &&
        Number(scenario[key]) <= max,
    ) &&
    Number(scenario.researchPercent) + Number(scenario.testingPercent) <= 100 &&
    Number.isInteger(Number(scenario.contributors)) &&
    Number.isInteger(Number(scenario.shiftWeeks))
  );
}
export function projectCapacity(scenario, items = tasks) {
  const included = phases.filter(
    (phase) => !scenario.excludedPhases.includes(phase.id),
  );
  const capacity =
    Math.max(0, Number(scenario.contributors) * Number(scenario.daysPerWeek)) ||
    0;
  const researchShare = Number(scenario.researchPercent) || 0,
    testingShare = Number(scenario.testingPercent) || 0;
  const invalid = !scenarioIsValid(scenario);
  const streamCapacity = {
    research: (capacity * researchShare) / 100,
    testing: (capacity * testingShare) / 100,
    implementation:
      (capacity * Math.max(0, 100 - researchShare - testingShare)) / 100,
  };
  const planned = included.flatMap((phase) => {
    const work = items.filter(
      (task) =>
        task.phaseId === phase.id &&
        task.scope !== "Dropped" &&
        task.scope !== "Handed off",
    );
    return work.map((task) => {
      const range = taskEffortRange(task);
      const effort = (range.min + range.max) / 2;
      const subject = task.title.toLowerCase();
      const stream = /research|interview|observation|findings/.test(subject)
        ? "research"
        : /testing|validation|benchmark|evaluation/.test(subject)
          ? "testing"
          : "implementation";
      return { ...taskWindow(task, scenario), effort, stream };
    });
  });
  // A handed-off item still has a delivery window and may gate the project,
  // even though it consumes no capacity from the internal planning scenario.
  const scheduled = items.filter(
    (task) =>
      !scenario.excludedPhases.includes(task.phaseId) &&
      task.scope !== "Dropped",
  );
  const maxWeek = Math.max(
    0,
    ...scheduled.map((task) => taskWindow(task, scenario).end),
  );
  const queues = { research: 0, testing: 0, implementation: 0 };
  const weeks = Array.from({ length: maxWeek }, (_, index) => {
    const week = index + 1;
    const demand = { research: 0, testing: 0, implementation: 0 };
    for (const task of planned)
      if (week >= task.start && week <= task.end)
        demand[task.stream] += task.effort / (task.end - task.start + 1);
    for (const stream of Object.keys(queues))
      queues[stream] = Math.max(
        0,
        queues[stream] + demand[stream] - streamCapacity[stream],
      );
    const over = Object.keys(demand).filter(
      (stream) => demand[stream] > streamCapacity[stream],
    );
    return {
      week,
      demand:
        Math.round(Object.values(demand).reduce((a, b) => a + b, 0) * 10) / 10,
      capacity,
      carry:
        Math.round(Object.values(queues).reduce((a, b) => a + b, 0) * 10) / 10,
      research: Math.round(demand.research * 10) / 10,
      testing: Math.round(demand.testing * 10) / 10,
      implementation: Math.round(demand.implementation * 10) / 10,
      conflict: over.length > 0,
      conflicts: over.join(", "),
    };
  });
  const carry = Object.values(queues).reduce((a, b) => a + b, 0);
  const blocked =
    invalid ||
    Object.keys(queues).some(
      (stream) => queues[stream] > 0 && !streamCapacity[stream],
    );
  const extension = Math.max(
    0,
    ...Object.keys(queues).map((stream) =>
      streamCapacity[stream]
        ? Math.ceil(queues[stream] / streamCapacity[stream])
        : 0,
    ),
  );
  return {
    weeks,
    capacity,
    carry,
    projectedWeek:
      blocked || !capacity || !maxWeek ? null : maxWeek + extension,
    scheduledWeek: maxWeek || null,
    ...scopeSummary(scenario, items),
  };
}
// A critical path is computed only after every dependency endpoint has an explicitly
// confirmed duration. Parallel resource constraints are outside this calculation.
export function criticalPath(items) {
  const byId = new Map(
    items
      .filter((item) => item.scope !== "Dropped")
      .map((item) => [item.id, item]),
  );
  // Dropping a prerequisite does not make the successor's dependency disappear.
  if (dependencies.some(({ from, to }) => byId.has(to) && !byId.has(from)))
    return null;
  const edges = dependencies.filter(
    ({ from, to }) => byId.has(from) && byId.has(to),
  );
  const ids = [...new Set(edges.flatMap(({ from, to }) => [from, to]))];
  if (!ids.length) return null;
  if (
    ids.some(
      (id) =>
        !byId.get(id)?.scheduleConfirmed ||
        !Number.isInteger(Number(byId.get(id).start)) ||
        Number(byId.get(id).end) < Number(byId.get(id).start),
    )
  )
    return null;
  const remaining = new Set(ids),
    distance = new Map(),
    previous = new Map();
  while (remaining.size) {
    const ready = [...remaining].filter((id) =>
      edges
        .filter((edge) => edge.to === id)
        .every((edge) => !remaining.has(edge.from)),
    );
    if (!ready.length) return null;
    for (const id of ready) {
      const predecessors = edges
        .filter((edge) => edge.to === id)
        .map((edge) => edge.from);
      const best = predecessors.sort(
        (a, b) => (distance.get(b) || 0) - (distance.get(a) || 0),
      )[0];
      const task = byId.get(id);
      distance.set(
        id,
        (distance.get(best) || 0) + Number(task.end) - Number(task.start) + 1,
      );
      if (best) previous.set(id, best);
      remaining.delete(id);
    }
  }
  let cursor = ids.sort((a, b) => distance.get(b) - distance.get(a))[0];
  const path = [];
  while (cursor) {
    path.unshift(cursor);
    cursor = previous.get(cursor);
  }
  return { ids: path, duration: distance.get(path[path.length - 1]) };
}
export function weekDate(startDate, week) {
  if (!startDate) return null;
  const date = new Date(`${startDate}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  date.setUTCDate(date.getUTCDate() + (week - 1) * 7);
  return date.toISOString().slice(0, 10);
}
