import { resolveLabel } from '../../../a1-web/src/labels/systemLabels.js'
import labels from '../../../../system/labels/documentation-navigation.json'
export const navLabel = key => resolveLabel(labels, 'en', `documentationNavigation.${key}`)
