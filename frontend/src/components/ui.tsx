import { useLayoutEffect, useId, useRef, type ReactNode, type ComponentProps } from 'react'
import { Link } from 'react-router'
import { X } from 'lucide-react'
export function Brand({ dark = false }: { dark?: boolean }) {
  return (
    <Link
      to="/"
      aria-label="acredit.ar, inicio"
      className={
        'font-display text-3xl font-extrabold tracking-[-.065em] ' +
        (dark ? 'text-white' : 'text-navy')
      }
    >
      acredit<span className={dark ? 'text-sky-300' : 'text-action'}>.ar</span>
    </Link>
  )
}
export function Heading({
  label,
  title,
  children,
}: {
  label: string
  title: string
  children?: ReactNode
}) {
  return (
    <div className="mb-6">
      <p className="eyebrow">{label}</p>
      <h1 className="mt-2">{title}</h1>
      {children && <div className="muted mt-2 leading-relaxed">{children}</div>}
    </div>
  )
}
export function Badge({ children }: { children: string }) {
  const tone =
    /error|agotad|anulad|cancelad|inválid|rechazad|bloquead|vencid|incorrect|sin conexión/i.test(
      children,
    )
      ? 'bg-rose-100 text-danger'
      : /disponibles|aprobad|válid|activa|publicad|entregad|acreditad/i.test(children)
        ? 'bg-emerald-100 text-success'
        : /últimos|pendiente|utilizada/i.test(children)
          ? 'bg-amber-100 text-amber-900'
          : 'bg-blue-100 text-blue-900'
  return (
    <span
      className={
        'inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold ' + tone
      }
    >
      <i className="size-1.5 rounded-full bg-current" />
      {children}
    </span>
  )
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return (
    <div
      role={error ? 'alert' : 'status'}
      className={
        'rounded-lg border p-3 text-sm ' +
        (error ? 'border-rose-200 bg-rose-50 text-danger' : 'border-blue-200 bg-blue-50')
      }
    >
      {children}
    </div>
  )
}
export function Field({
  label,
  children,
  error,
}: {
  label: string
  children: ReactNode
  error?: string
}) {
  return (
    <label className="grid content-start gap-1.5 text-sm font-semibold">
      {label}
      {children}
      {error && (
        <span role="alert" className="text-danger">
          {error}
        </span>
      )}
    </label>
  )
}
export function Input({
  label,
  error,
  ...props
}: ComponentProps<'input'> & { label: string; error?: string }) {
  const inputId = useId()
  const id = props.id ?? inputId
  return (
    <div className="grid content-start gap-1.5 text-sm font-semibold">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        className="control"
        aria-describedby={error ? id + '-error' : undefined}
        aria-invalid={!!error}
        {...props}
      />
      {error && (
        <span id={id + '-error'} role="alert" className="text-danger">
          {error}
        </span>
      )}
    </div>
  )
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId()
  useLayoutEffect(() => {
    const dialog = ref.current!
    const trigger = document.activeElement
    dialog.showModal()
    return () => {
      dialog.close()
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      onCancel={close}
      className="panel m-auto w-[calc(100%-2rem)] max-w-lg text-ink shadow-xl backdrop:bg-navy/55"
    >
      <div className="between mb-4">
        <h2 id={id}>{title}</h2>
        <button type="button" className="btn" aria-label="Cerrar" onClick={close}>
          <X size={18} />
        </button>
      </div>
      <div className="stack">{children}</div>
    </dialog>
  )
}
export function Message({
  title,
  children,
  to = '/',
  action = 'Volver al inicio',
}: {
  title: string
  children?: ReactNode
  to?: string
  action?: string
}) {
  return (
    <div className="wrap py-12">
      <Heading title={title} label="acredit.ar">
        {children}
      </Heading>
      <Link className="primary" to={to}>
        {action}
      </Link>
    </div>
  )
}
