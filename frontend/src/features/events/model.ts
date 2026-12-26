export type Category = {
  id: string
  name: string
  cents: number
  description: string
  committed: number
  quota: number
  max: number
}
export type Listing = {
  mode?: string
  country?: string
  zone?: string
  speakers?: string
  sponsors?: string
  slug: string
  name: string
  category: string
  date: string
  hour: string
  city: string
  venue: string
  address: string
  image: string
  organizer: string
  status: string
  capacity: number
  sold: number
  reserved: number
  limit: number
  minutes: number
  tiers: Category[]
  description: string
  program: string
  policy: string
  faq: string
  contact: string
  methods: string[]
  unique: boolean
  representatives: string[]
  accreditors: string[]
  featured?: boolean
}
export type Catalog = { events: Listing[]; hero?: string }
export const available = (e: Listing) => Math.max(0, e.capacity - e.sold - e.reserved)
export const selling = (e: Listing) =>
  ['Entradas disponibles', 'Últimos lugares', 'Publicado'].includes(e.status) && available(e) > 0
const money = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 })
export const amount = (cents: number) => 'ARS ' + money.format(cents / 100)
export function parseCents(input: string): number | null {
  const match = /^(\d+)(?:[.,](\d{1,2}))?$/.exec(input.trim())
  if (!match) return null
  const cents = Number(match[1] + (match[2] ?? '').padEnd(2, '0'))
  return Number.isSafeInteger(cents) ? cents : null
}
export const dateLabel = (date: string) =>
  new Date(date + 'T12:00:00').toLocaleDateString('es-AR', { dateStyle: 'long' })
export const locationLabel = (e: Listing) =>
  e.mode === 'Virtual'
    ? 'Virtual'
    : [e.venue, e.city, e.country || 'Argentina'].filter(Boolean).join(', ')
export const eventUrl = (e: Listing) => '/eventos/' + e.slug
export const paymentOptions = ['Mercado Pago', 'Pago internacional', 'Efectivo con representante']
