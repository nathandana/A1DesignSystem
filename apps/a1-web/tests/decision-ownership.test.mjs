import test from 'node:test'
import assert from 'node:assert/strict'
import { anchors, chartRow, decisionMatrix, distribution, roundDistribution } from '../src/pages/decision-ownership/model.js'

test('all sixteen anchor values match the hypothetical matrix', () => {
  anchors.forEach((x, i) => anchors.forEach((y, j) => {
    distribution(x, y).forEach((value, k) => assert.ok(Math.abs(value - decisionMatrix[i][j][k]) < 1e-9))
  }))
})
test('interpolates between four cells and displays exactly 100 percent', () => {
  const values = distribution(50, 50)
  values.forEach((value, k) => assert.ok(Math.abs(value - (decisionMatrix[1][1][k] + decisionMatrix[1][2][k] + decisionMatrix[2][1][k] + decisionMatrix[2][2][k]) / 4) < 1e-9))
  for (let x = 0; x <= 100; x += 0.7) for (let y = 0; y <= 100; y += 3.1) {
    const result = distribution(x, y)
    assert.ok(result.every(n => n >= 0))
    assert.equal(roundDistribution(result).reduce((a,b) => a+b, 0), 100)
  }
})


test('comparison chart rows have exact 100 percent stack totals', () => {
  for (let x = 0; x <= 100; x += 0.1) for (const y of anchors) {
    const row = chartRow('comparison', distribution(x, y))
    assert.equal(row.architecture + row.governance + row.agent + row.business, 100)
  }
})
