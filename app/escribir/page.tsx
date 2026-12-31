'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'

const MAX_PALABRAS = 700

export default function EscribirPage() {
  const router = useRouter()
  const [userId, setUserId] = useState<string | null>(null)
  const [reto, setReto] = useState<any>(null)
  const [titulo, setTitulo] = useState('')
  const [contenido, setContenido] = useState('')
  const [mensaje, setMensaje] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [cargando, setCargando] = useState(false)

  // Contar palabras en tiempo real
  const numPalabras = contenido.trim() === ''
    ? 0
    : contenido.trim().split(/\s+/).length

  const excedeLimite = numPalabras > MAX_PALABRAS

  useEffect(() => {
    const cargarDatos = async () => {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        router.push('/login')
        return
      }
      setUserId(user.id)

      // Cargar el último reto activo en fase de escritura
      const { data: retos } = await supabase
        .from('retos')
        .select('*')
        .eq('estado', 'escritura')
        .order('created_at', { ascending: false })
        .limit(1)

      if (retos && retos.length > 0) {
        setReto(retos[0])
      }
    }
    cargarDatos()
  }, [router])

  const handleEnviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!userId || !reto || excedeLimite || numPalabras === 0) return

    setCargando(true)
    setMensaje('')

    const { error } = await supabase.from('relatos').insert([
      {
        reto_id: reto.id,
        autor_id: userId,
        titulo: titulo.trim(),
        contenido: contenido.trim(),
        num_palabras: numPalabras,
      },
    ])

    if (error) {
      setMensaje(
        error.code === '23505'
          ? 'Ya has enviado un relato para este reto.'
          : `Error al enviar: ${error.message}`
      )
      setCargando(false)
      return
    }

    setEnviado(true)
    setCargando(false)
  }

  if (enviado) {
    return (
      <main className="min-h-screen bg-zinc-50 flex items-center justify-center p-6 text-zinc-900">
        <div className="max-w-md w-full bg-white p-8 rounded-xl border border-zinc-200 text-center">
          <h1 className="text-2xl font-bold mb-2">¡Relato enviado!</h1>
          <p className="text-zinc-600 mb-6">
            Tu historia ya participa en <strong>{reto?.titulo}</strong>. Cuando se cierre el plazo de escritura, recibirás tus 5 relatos aleatorios para valorar.
          </p>
          <Link href="/" className="inline-block bg-zinc-900 text-white px-5 py-2.5 rounded-lg font-medium">
            Volver al inicio
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-zinc-50 text-zinc-900 p-6 md:p-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-6 flex items-center justify-between">
          <Link href="/" className="text-sm text-zinc-600 hover:underline">
            ← Volver al inicio
          </Link>
        </div>

        {reto ? (
          <div className="bg-white p-6 rounded-xl border border-zinc-200 mb-6 shadow-sm">
            <span className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              Reto activo
            </span>
            <h1 className="text-2xl font-bold mt-1">{reto.titulo}</h1>
            <p className="text-zinc-600 mt-2">{reto.reglas}</p>
          </div>
        ) : (
          <div className="bg-white p-6 rounded-xl border border-zinc-200 mb-6">
            Cargando el reto de la semana...
          </div>
        )}

        <form onSubmit={handleEnviar} className="bg-white p-6 rounded-xl border border-zinc-200 shadow-sm space-y-5">
          <div>
            <label className="block text-sm font-medium mb-1">Título del relato</label>
            <input
              type="text"
              required
              value={titulo}
              onChange={(e) => setTitulo(e.target.value)}
              className="w-full border border-zinc-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-zinc-900"
              placeholder="Escribe el título de tu historia..."
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium">Tu relato</label>
              <span
                className={`text-sm font-semibold ${
                  excedeLimite ? 'text-red-600' : 'text-zinc-500'
                }`}
              >
                {numPalabras} / {MAX_PALABRAS} palabras
              </span>
            </div>
            <textarea
              required
              rows={14}
              value={contenido}
              onChange={(e) => setContenido(e.target.value)}
              className={`w-full border rounded-lg p-3 leading-relaxed focus:outline-none focus:ring-2 ${
                excedeLimite
                  ? 'border-red-400 focus:ring-red-500'
                  : 'border-zinc-300 focus:ring-zinc-900'
              }`}
              placeholder="Empieza a escribir aquí..."
            />
            {excedeLimite && (
              <p className="text-xs text-red-600 mt-1">
                Te has pasado del límite de {MAX_PALABRAS} palabras. Recorta {numPalabras - MAX_PALABRAS} palabras para poder enviarlo.
              </p>
            )}
          </div>

          {mensaje && (
            <p className="text-sm text-red-600 bg-red-50 p-3 rounded-lg border border-red-200">
              {mensaje}
            </p>
          )}

          <button
            type="submit"
            disabled={cargando || excedeLimite || numPalabras === 0 || !reto}
            className="w-full bg-zinc-900 text-white py-3 rounded-lg font-medium hover:bg-zinc-800 disabled:opacity-50"
          >
            {cargando ? 'Enviando...' : 'Publicar relato'}
          </button>
        </form>
      </div>
    </main>
  )
}