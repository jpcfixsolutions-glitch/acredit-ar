import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { Field, Heading, Input, Notice, Message } from '@/components/ui'
import { useSite } from '@/layouts/Site'
import { authSchema, countries } from './schemas'
const titles: Record<string, string> = {
  login: 'Iniciar sesión',
  registro: 'Creá tu cuenta',
  recuperar: 'Recuperá tu contraseña',
  nueva: 'Elegí una nueva contraseña',
  personal: 'Acceso del personal',
  verificar: 'Verificá tu correo',
  telefono: 'Verificá tu WhatsApp',
  segundo: 'Verificación en dos pasos',
}
export default function Auth() {
  const { mode = '' } = useParams()
  return Object.hasOwn(titles, mode) ? (
    <Access key={mode} mode={mode} />
  ) : (
    <Message title="Página no encontrada" />
  )
}
function Access({ mode }: { mode: string }) {
  const { cart, signIn } = useSite(),
    navigate = useNavigate()
  const [visible, toggle] = useState(false),
    [done, setDone] = useState(false)
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(authSchema(mode)) })
  const signup = mode === 'registro',
    reset = mode === 'nueva',
    forgot = mode === 'recuperar'
  function enter() {
    signIn()
    navigate(cart.units.length ? '/compra/asistentes' : '/cuenta')
  }
  function submit() {
    if (forgot || reset) setDone(true)
    else if (signup) navigate('/auth/verificar')
    else if (mode === 'personal') navigate('/auth/segundo')
    else enter()
  }
  return (
    <div className="mx-auto max-w-[620px] px-5 py-10 sm:py-14">
      <Heading label="Mi cuenta" title={titles[mode]}>
        Vista local. Usá datos y claves ficticios.
      </Heading>
      {done ? (
        <section className="panel stack">
          <Notice>
            {forgot
              ? 'El envío del enlace todavía no está disponible.'
              : mode === 'segundo'
                ? 'No se inició una sesión de personal.'
                : 'La contraseña no se modificó.'}
          </Notice>
          <Link to={forgot ? '/auth/nueva' : '/auth/login'} className="primary">
            {forgot ? 'Ver restablecimiento' : 'Volver a iniciar sesión'}
          </Link>
          {forgot && (
            <Link to="/estado/enlace-vencido" className="link">
              Mi enlace venció
            </Link>
          )}
        </section>
      ) : ['verificar', 'telefono', 'segundo'].includes(mode) ? (
        <form
          className="panel stack"
          onSubmit={(ev) => {
            ev.preventDefault()
            if (mode === 'verificar') navigate('/auth/telefono')
            else if (mode === 'segundo') setDone(true)
            else enter()
          }}
        >
          <Notice>
            No se envió ningún código. Usá seis dígitos ficticios para revisar el formulario.
          </Notice>
          <Input label="Código de verificación" inputMode="numeric" pattern="[0-9]{6}" required />
          <button className="primary">Continuar</button>
          <button type="button" disabled className="secondary">
            Reenviar código
          </button>
        </form>
      ) : (
        <form className="panel stack" autoComplete="off" noValidate onSubmit={handleSubmit(submit)}>
          {cart.units.length > 0 && (
            <Notice>
              Guardamos tu selección de {cart.units.length} entradas mientras completás este paso.
            </Notice>
          )}
          <div className={signup ? 'fields' : 'stack'}>
            {signup && (
              <>
                <Input label="Nombre" {...register('first')} error={errors.first?.message} />
                <Input label="Apellido" {...register('last')} error={errors.last?.message} />
                <Field label="País">
                  <select className="control" {...register('country')}>
                    {countries.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
              </>
            )}
            {!reset && (
              <Input
                label="Correo electrónico"
                type="email"
                {...register('email')}
                error={errors.email?.message}
              />
            )}
            {signup && (
              <Input
                label="WhatsApp con código internacional"
                type="tel"
                placeholder="+54 11…"
                {...register('phone')}
                error={errors.phone?.message}
              />
            )}
          </div>
          {!forgot && (
            <div className="flex items-end gap-2">
              <div className="grow">
                <Input
                  label="Contraseña"
                  autoComplete="new-password"
                  type={visible ? 'text' : 'password'}
                  {...register('password')}
                  error={errors.password?.message}
                />
              </div>
              <button
                type="button"
                aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="secondary"
                onClick={() => toggle(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          )}
          {(reset || signup) && (
            <Input
              label="Repetí la contraseña"
              autoComplete="new-password"
              type="password"
              {...register('repeat')}
              error={errors.repeat?.message}
            />
          )}
          {signup && (
            <>
              <label className="row min-h-11 text-sm">
                <input type="checkbox" {...register('terms')} />
                Acepto los términos y condiciones.
              </label>
              {errors.terms && <Notice error>{errors.terms.message}</Notice>}
              <label className="row min-h-11 text-sm">
                <input type="checkbox" />
                Quiero recibir promociones (opcional).
              </label>
              <p className="muted">
                El correo y WhatsApp se usarán para las comunicaciones de compra. No se envían
                mensajes en esta vista.
              </p>
            </>
          )}
          <button className="primary" disabled={isSubmitting}>
            {signup
              ? 'Crear cuenta'
              : reset
                ? 'Cambiar contraseña'
                : forgot
                  ? 'Solicitar enlace'
                  : 'Ingresar'}
          </button>
          {mode === 'login' ? (
            <div className="between">
              <Link className="link" to="/auth/recuperar">
                Olvidé mi contraseña
              </Link>
              <Link className="link" to="/auth/registro">
                Crear cuenta
              </Link>
            </div>
          ) : (
            <Link className="secondary" to="/auth/login">
              Ya tengo una cuenta
            </Link>
          )}
        </form>
      )}
    </div>
  )
}
