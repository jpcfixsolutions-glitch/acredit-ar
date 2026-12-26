import { attendee } from '../auth/schemas'
import type { Unit } from './cart'

export function attendeeStatus(units: Unit[], unique: boolean) {
  const documents = new Set<string>()
  return units.map(({ person }) => {
    const result = attendee.safeParse(person)
    if (!result.success) return 'incomplete'
    if (unique) {
      const { documentType, documentNumber, country } = result.data
      const key = JSON.stringify([
        country,
        documentType,
        documentNumber.replace(/[ .-]/g, '').toUpperCase(),
      ])
      if (documents.has(key)) return 'duplicate'
      documents.add(key)
    }
    return 'complete'
  })
}
