export const decisionMatrix = [
  [[0,20,55,25],[0,30,50,20],[0,35,50,15],[0,40,50,10]],
  [[25,15,35,25],[35,15,30,20],[45,15,25,15],[55,15,20,10]],
  [[40,15,20,25],[45,20,15,20],[60,15,10,15],[70,15,5,10]],
  [[45,15,15,25],[55,12,13,20],[70,8,7,15],[80,7,3,10]],
]
export const anchors = [0, 100 / 3, 200 / 3, 100]
export const maturityLabels = ['Instructions-based approach', 'Component-based design system', 'Intelligent design system', 'Mature intelligent design system']
export const familiarityLabels = ['Greenfield project', 'New product in an existing ecosystem', 'Established enterprise application', 'Established public website']
export const categories = [
  { key: 'architecture', label: 'Architecturally encapsulated', tone: 'success', example: 'Button appearance, focus behavior and maintained patterns are implemented once.' },
  { key: 'governance', label: 'Rules and skills', tone: 'accent', example: 'A rule limits primary actions; a skill guides component discovery.' },
  { key: 'agent', label: 'Agent or designer', tone: 'warn', example: 'Choose a suitable pattern and write task-specific supporting copy.' },
  { key: 'business', label: 'User or business', tone: 'info', example: 'Set the objective, payment policy and the user’s selected amount.' },
]
const clamp = value => Math.max(0, Math.min(100, Number.isFinite(value) ? value : 0))
export const closestStage = value => Math.min(3, Math.round(clamp(value) * 3 / 100))
export function distribution(maturity, familiarity) {
  const x = clamp(maturity) * 3 / 100
  const y = clamp(familiarity) * 3 / 100
  const x0 = Math.min(2, Math.floor(x)), y0 = Math.min(2, Math.floor(y))
  const dx = x - x0, dy = y - y0
  return categories.map((_, i) =>
    decisionMatrix[x0][y0][i] * (1-dx) * (1-dy) + decisionMatrix[x0+1][y0][i] * dx * (1-dy) +
    decisionMatrix[x0][y0+1][i] * (1-dx) * dy + decisionMatrix[x0+1][y0+1][i] * dx * dy)
}
export function roundDistribution(values) {
  const rounded = values.map(Math.floor)
  const remainder = 100 - rounded.reduce((a, b) => a + b, 0)
  const order = values.map((value, index) => ({ index, fraction: value - rounded[index] })).sort((a,b) => b.fraction - a.fraction || a.index - b.index)
  for (let i = 0; i < remainder; i++) rounded[order[i].index]++
  return rounded
}
export function chartRow(name, values) {
  // Keep stacked totals exactly 100 for the chart's automatically scaled axis.
  const projected = [...values]
  projected[3] = 100 - (projected[0] + projected[1] + projected[2])
  return Object.fromEntries([['name', name], ...categories.map((category, i) => [category.key, projected[i]])])
}
