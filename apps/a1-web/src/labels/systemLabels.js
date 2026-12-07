import patternAiLabels from '../../../../system/labels/pattern-ai.json'
import bannerPatternLabels from '../../../../system/labels/banner-patterns.json'
import designWithA1Labels from '../../../../system/labels/design-with-a1.json'
import appLabels       from '../../../../system/labels/app.json'
import jsonPreviewLabels from '../../../../system/labels/json-preview.json'
import jsonValidationLabels from '../../../../system/labels/json-validation.json'
import actionLabels    from '../../../../system/labels/action.json'
import backlogLabels   from '../../../../system/labels/backlog.json'
import calendarLabels  from '../../../../system/labels/calendar.json'
import canvasLabels    from '../../../../system/labels/canvas.json'
import stickyNoteLabels from '../../../../system/labels/sticky-note.json'
import customBlockLabels from '../../../../system/labels/custom-block.json'
import codeLabels      from '../../../../system/labels/code.json'
import fieldLabels     from '../../../../system/labels/field.json'
import statusBarLabels from '../../../../system/labels/status-bar.json'
import treeMenuLabels  from '../../../../system/labels/tree-menu.json'

import verificationDialogLabels from '../../../../system/labels/verification-dialog.json'
import overflowMenuLabels from '../../../../system/labels/overflow-menu.json'

import navigationTreeLabels from '../../../../system/labels/navigation-tree.json'
import configuratorPresentationLabels from '../../../../system/labels/configurator-presentation.json'

export const SYSTEM_LABELS = {
  label: {
    ...appLabels.label,
    ...patternAiLabels.label,
    ...bannerPatternLabels.label,
    ...designWithA1Labels.label,
    ...jsonValidationLabels.label,
    ...jsonPreviewLabels.label,
    ...actionLabels.label,
    ...overflowMenuLabels.label,
    ...verificationDialogLabels.label,
    ...backlogLabels.label,
    ...calendarLabels.label,
    ...canvasLabels.label,
    ...stickyNoteLabels.label,
    ...codeLabels.label,
    ...customBlockLabels.label,
    ...fieldLabels.label,
    ...statusBarLabels.label,
    ...treeMenuLabels.label,
    ...navigationTreeLabels.label,
    ...configuratorPresentationLabels.label,
  },
}

export function resolveLabel(labels, locale, key, fallback) {
  if (!key || !labels) return fallback ?? key
  const parts = key.split('.')
  let node = labels.label
  for (const part of parts) {
    if (node == null || typeof node !== 'object') return fallback ?? key
    node = node[part]
  }
  if (node == null) return fallback ?? key
  if (locale && node.locale?.[locale] != null) return node.locale[locale]
  return node.$value ?? fallback ?? key
}
