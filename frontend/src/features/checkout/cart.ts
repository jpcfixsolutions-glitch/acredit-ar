import { available, selling, type Category, type Listing } from '../events/model'
export type Person = {
  first: string
  last: string
  documentType: string
  documentNumber: string
  country: string
  email: string
  phone: string
}
export type Unit = { id: string; tier: Category; person: Person; previousPerson?: Person }
export type Cart = { slug: string; units: Unit[]; expiresAt?: number; preview?: true }
export const blank: Person = {
  first: '',
  last: '',
  documentType: 'DNI',
  documentNumber: '',
  country: 'Argentina',
  email: '',
  phone: '',
}
export const hasData = (u: Unit) =>
  u.person !== blank &&
  Object.entries(blank).some(([key, value]) => u.person[key as keyof Person] !== value)
export function canAdd(event: Listing, units: Unit[], tier: Category) {
  return (
    selling(event) &&
    units.length < Math.min(event.limit, available(event)) &&
    units.filter((item) => item.tier.id === tier.id).length <
      Math.min(tier.max, tier.quota - tier.committed)
  )
}
export function add(event: Listing, units: Unit[], tier: Category): Unit[] {
  return canAdd(event, units, tier)
    ? [...units, { id: crypto.randomUUID(), tier: { ...tier }, person: blank }]
    : units
}
export const remove = (units: Unit[], id: string) => units.filter((u) => u.id !== id)
export const update = (units: Unit[], id: string, person: Person) =>
  units.map((u) => (u.id === id ? { ...u, person, previousPerson: undefined } : u))
export function toggleBuyer(units: Unit[], id: string, buyer: Person, checked: boolean) {
  return units.map((unit) =>
    unit.id !== id
      ? unit
      : checked
        ? { ...unit, person: buyer, previousPerson: unit.person }
        : { ...unit, person: unit.previousPerson ?? blank, previousPerson: undefined },
  )
}
export const total = (units: Unit[]) => units.reduce((sum, item) => sum + item.tier.cents, 0)
export const remaining = (expiresAt: number, now: number) =>
  Math.max(0, Math.ceil((expiresAt - now) / 1000))
