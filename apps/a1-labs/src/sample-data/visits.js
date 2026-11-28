import { datasetCount } from './sizes.js'

const visits = [
  { name: 'Riverside group visit', owner: 'Alex Morgan', status: 'Approved', date: '2026-12-12', visitors: 8, location: 'Riverside Park' },
  { name: 'Woodland school morning', owner: 'Sam Rivera', status: 'In review', date: '2026-12-14', visitors: 24, location: 'Woodland Center' },
  { name: 'Meadow volunteer session', owner: 'Priya Shah', status: 'Approved', date: '2026-12-15', visitors: 12, location: 'Meadow Garden' },
  { name: 'Harbor photography walk', owner: 'Jordan Lee', status: 'Draft', date: '2026-12-16', visitors: 6, location: 'Harbor Point' },
  { name: 'Family nature club', owner: 'Casey Brown', status: 'In review', date: '2026-12-18', visitors: 16, location: 'Riverside Park' },
  { name: 'Winter bird count', owner: 'Taylor Reed', status: 'Approved', date: '2026-12-20', visitors: 10, location: 'Woodland Center' },
]

export function buildVisits(size = 'medium') {
  return Array.from({ length: datasetCount(size) }, (_, index) => {
    const visit = visits[index % visits.length]
    const group = Math.floor(index / visits.length)
    return {
      ...visit,
      id: `NS-${2048 + index}`,
      name: group ? `${visit.name} · Group ${group + 1}` : visit.name,
      date: group ? new Date(Date.UTC(2026, 11, 12 + index)).toISOString().slice(0, 10) : visit.date,
      visitors: visit.visitors + (group % 5) * 2,
    }
  })
}
