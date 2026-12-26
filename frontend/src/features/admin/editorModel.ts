import type { Listing } from '../events/model'
export type Draft = Listing & {
  mode: string
  zone: string
  country: string
  region: string
  end: string
  finish: string
  speakers: string
  sponsors: string
  social: string
  phone: string
  featureStart: string
  featureEnd: string
  startSale: string
  endSale: string
  message: string
  stages: {
    name: string
    tier: string
    start: string
    end: string
    cents: number
    limit: number
    enabled: boolean
  }[]
  fields: {
    label: string
    type: string
    tier: string
    help: string
    required: boolean
    options: string
  }[]
}
export function draft(e: Listing, create: boolean): Draft {
  return {
    ...e,
    ...(create
      ? {
          name: '',
          organizer: '',
          category: '',
          date: '',
          city: '',
          venue: '',
          address: '',
          slug: '',
          sold: 0,
          reserved: 0,
          status: 'Borrador',
          capacity: 100,
          description: '',
          contact: '',
          faq: '',
          program: '',
          policy: '',
          representatives: [],
          accreditors: [],
          featured: false,
          methods: [],
          image: '',
          tiers: [{ ...e.tiers[0], committed: 0, quota: 100, cents: 0 }],
        }
      : {}),
    mode: 'Presencial',
    zone: 'ART',
    country: 'Argentina',
    region: '',
    end: '',
    finish: '',
    speakers: '',
    sponsors: '',
    social: '',
    phone: '',
    featureStart: '',
    featureEnd: '',
    startSale: '',
    endSale: '',
    message: '',
    stages: [],
    fields: [],
  }
}
export function validate(e: Draft): string[] {
  const names = e.tiers.map((t) => t.name.trim().toLowerCase())
  const validTier = (id: string) => e.tiers.some((t) => t.id === id)
  const integer = (n: number, min = 0) => Number.isSafeInteger(n) && n >= min
  return [
    !e.name.trim() ||
    !e.organizer.trim() ||
    !e.category.trim() ||
    (e.mode !== 'Virtual' && (!e.city.trim() || !e.venue.trim()))
      ? 'Completá los datos generales del evento.'
      : '',
    !e.date ||
    !e.hour ||
    !e.zone ||
    (e.end && e.end < e.date) ||
    (e.finish && (!e.end || e.end === e.date) && e.finish <= e.hour)
      ? 'Revisá las fechas y horarios.'
      : '',
    !integer(e.capacity, Math.max(1, e.sold + e.reserved))
      ? 'La capacidad debe cubrir las entradas vendidas y las reservas.'
      : '',
    !integer(e.minutes, 1) || !integer(e.limit, 1) || e.limit > 50
      ? 'Revisá los límites de compra y reserva.'
      : '',
    !names.length ||
    names.includes('') ||
    new Set(names).size !== names.length ||
    e.tiers.some(
      (t) =>
        !integer(t.cents) ||
        !Number.isSafeInteger(t.cents * e.limit) ||
        !integer(t.max, 1) ||
        !integer(t.quota, Math.max(1, t.committed)) ||
        t.quota > e.capacity,
    )
      ? 'Revisá los nombres únicos, precios y cupos de las categorías.'
      : '',
    (e.startSale && e.endSale && e.startSale > e.endSale) ||
    e.stages.some(
      (s, i) =>
        !s.name.trim() ||
        !validTier(s.tier) ||
        !s.start ||
        !s.end ||
        s.start > s.end ||
        !integer(s.limit) ||
        !integer(s.cents) ||
        !Number.isSafeInteger(s.cents * e.limit) ||
        s.start < e.startSale ||
        (e.endSale && s.end > e.endSale) ||
        (s.enabled &&
          e.stages
            .slice(0, i)
            .some((p) => p.enabled && p.tier === s.tier && p.start <= s.end && s.start <= p.end)),
    )
      ? 'Revisá el período de venta y evitá etapas superpuestas por categoría.'
      : '',
    e.fields.some(
      (f) =>
        !f.label.trim() ||
        (f.tier && !validTier(f.tier)) ||
        (f.type.startsWith('Selec') && !f.options.trim()),
    )
      ? 'Completá los campos de asistentes y sus opciones.'
      : '',
    e.featureStart && e.featureEnd && e.featureStart > e.featureEnd
      ? 'Revisá las fechas del destacado.'
      : '',
    e.slug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(e.slug)
      ? 'Usá letras minúsculas, números y guiones en la URL personalizada.'
      : '',
    !e.methods.length ||
    (e.methods.includes('Efectivo con representante') && !e.representatives.length)
      ? 'Elegí un método de pago y personal para el cobro en efectivo.'
      : '',
  ].filter(Boolean)
}
