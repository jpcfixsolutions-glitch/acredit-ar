import {
  LayoutGrid,
  CalendarDays,
  Layers,
  Ticket,
  ShieldCheck,
  Banknote,
  Users,
  ScanLine,
  Mail,
  ChartColumn,
  Settings2,
  History,
} from 'lucide-react'
export const roles: Record<string, string> = {
  admin: 'Administración',
  organizador: 'Organizador',
  efectivo: 'Representante',
  acreditacion: 'Acreditación',
}
export const views = [
  ['dashboard', 'Dashboard', 'Resumen operativo', LayoutGrid],
  ['eventos', 'Eventos', 'Gestión de eventos', CalendarDays],
  ['inventario', 'Inventario y entradas', 'Inventario y cupos', Layers],
  ['ordenes', 'Órdenes de compra', 'Órdenes de compra', Ticket],
  ['asistentes', 'Asistentes', 'Asistentes', Users],
  ['pagos', 'Pagos', 'Pagos y conciliación', ShieldCheck],
  ['cobros', 'Cobros en efectivo', 'Cobros en efectivo', Banknote],
  ['organizaciones', 'Organizaciones', 'Organizaciones', Users],
  ['usuarios', 'Usuarios', 'Usuarios y permisos', Users],
  ['representantes', 'Representantes', 'Representantes', Users],
  ['acreditadores', 'Acreditadores', 'Personal de acreditación', ScanLine],
  ['acreditaciones', 'Acreditaciones', 'Acreditaciones', ScanLine],
  ['notificaciones', 'Notificaciones', 'Notificaciones', Mail],
  ['reportes', 'Reportes', 'Reportes y estadísticas', ChartColumn],
  ['auditoria', 'Auditoría', 'Auditoría', ShieldCheck],
  ['configuracion', 'Configuración', 'Configuración', Settings2],
] as const
const assigned = [
  'dashboard',
  'eventos',
  'inventario',
  'asistentes',
  'pagos',
  'acreditaciones',
  'reportes',
]
export function navigation(role: string) {
  if (role === 'admin') return views
  if (role === 'organizador') return views.filter(([key]) => assigned.includes(key))
  return [
    [
      'inicio',
      'Inicio',
      role === 'efectivo' ? 'Cobros presenciales' : 'Control de ingreso',
      role === 'efectivo' ? Banknote : ScanLine,
    ],
    ['historial', 'Historial', 'Historial de operaciones', History],
  ] as const
}
