'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'

export default function LoginPage() {
  const router = useRouter()
  const [modo, setModo] = useState<'login' | 'registro'>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [username, setUsername] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [esExito, setEsExito] = useState(false)
  const [cargando, setCargando] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setCargando(true)
    setMensaje('')
    setEsExito(false)

    if (modo === 'registro') {
      // Crear usuario en Supabase Auth enviando el username para el trigger
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            username: username.trim(),
          },
        },
      })

      if (error) {
        setMensaje(`Error al registrarse: ${error.message}`)
        setCargando(false)
        return
      }

      // Si Confirm email está activo, data.session será null hasta que pulse el enlace
      if (data.session) {
        router.push('/')
        router.refresh()
      } else {
        setEsExito(true)
        setMensaje('Cuenta creada. Revisa tu correo para confirmar tu cuenta antes de iniciar sesión.')
        setCargando(false)
      }
    } else {
      // Iniciar sesión
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) {
        setMensaje(`Error al iniciar sesión: ${error.message}`)
        setCargando(false)
        return
      }
      router.push('/')
      router.refresh()
    }
  }

  return (
    <main className="min-h-screen bg-zinc-50 flex items-center justify-center p-4 text-zinc-900">
      <div className="w-full max-w-md bg-white p-8 rounded-xl border border-zinc-200 shadow-sm">
        <h1 className="text-2xl font-bold mb-1">
          {modo === 'login' ? 'Iniciar sesión' : 'Crear cuenta'}
        </h1>
        <p className="text-sm text-zinc-500 mb-6">
          {modo === 'login'
            ? 'Entra para enviar tu relato y valorar los de la semana.'
            : 'Elige tu seudónimo de escritor para empezar.'}
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          {modo === 'registro' && (
            <div>
              <label className="block text-sm font-medium mb-1">Nombre / Seudónimo</label>
              <input
                type="text"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
                placeholder="Ej. PlumaErrante"
              />
            </div>
          )}

          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              placeholder="tu@email.com"
            />
          </div>

          <div>
            <label className="block text-sm font-medium mb-1">Contraseña</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          {mensaje && (
            <p
              className={`text-sm p-3 rounded-lg border ${
                esExito
                  ? 'text-green-700 bg-green-50 border-green-200'
                  : 'text-red-600 bg-red-50 border-red-200'
              }`}
            >
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando}
            className="w-full bg-zinc-900 text-white py-2.5 rounded-lg font-medium hover:bg-zinc-800 disabled:opacity-50"
          >
            {cargando
              ? 'Procesando...'
              : modo === 'login'
              ? 'Entrar'
              : 'Registrarse'}
          </button>
        </form>

        <div className="mt-6 text-center text-sm text-zinc-600">
          {modo === 'login' ? (
            <>
              ¿Aún no tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => {
                  setModo('registro')
                  setMensaje('')
                  setEsExito(false)
                }}
                className="font-semibold text-zinc-900 underline"
              >
                Regístrate aquí
              </button>
            </>
          ) : (
            <>
              ¿Ya tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => {
                  setModo('login')
                  setMensaje('')
                  setEsExito(false)
                }}
                className="font-semibold text-zinc-900 underline"
              >
                Inicia sesión
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}