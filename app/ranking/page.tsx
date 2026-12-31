'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { supabase } from '../../lib/supabase'

interface Reto {
  id: number
  titulo: string
  estado: string
}

interface ValoracionRanking {
  relato_id: number
  reto_id: number
  puntuacion: number
  relatos?: {
    id: number
    titulo: string
    autor_id: string
  } | null
}

interface FilaRanking {
  relato_id: number
  titulo: string
  reto_id: number
  media: number
  votos: number
  suma: number
}

export default function RankingPage() {
  const [retos, setRetos] = useState<Reto[]>([])
  const [retoSeleccionado, setRetoSeleccionado] = useState<number | 'todos'>('todos')
  const [filas, setFilas] = useState<FilaRanking[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const cargarRanking = async () => {
    setLoading(true)
    setError(null)

    // 1. Cargar lista de retos para el filtro
    const { data: retosData, error: retosError } = await supabase
      .from('retos')
      .select('id, titulo, estado')
      .order('created_at', { ascending: false })

    if (retosError) {
      setError(`Error al cargar los retos: ${retosError.message}`)
      setLoading(false)
      return
    }

    setRetos((retosData as Reto[]) || [])

    // 2. Cargar todas las valoraciones completadas junto con los datos básicos del relato
    const { data: valData, error: valError } = await supabase
      .from('valoraciones')
      .select('relato_id, reto_id, puntuacion, relatos(id, titulo, autor_id)')
      .eq('completada', true)
      .not('puntuacion', 'is', null)

    if (valError) {
      setError(`Error al cargar las valoraciones: ${valError.message}`)
      setLoading(false)
      return
    }

    // 3. Agrupar por relato y calcular media y total de votos
    const mapa = new Map<number, FilaRanking>()
    const lista = (valData as unknown as ValoracionRanking[]) || []

    for (const item of lista) {
      if (!item.relato_id || item.puntuacion === null) continue
      const existente = mapa.get(item.relato_id)

      if (existente) {
        existente.suma += item.puntuacion
        existente.votos += 1
        existente.media = existente.suma / existente.votos
      } else {
        mapa.set(item.relato_id, {
          relato_id: item.relato_id,
          titulo: item.relatos?.titulo ?? `Relato #${item.relato_id}`,
          reto_id: item.reto_id,
          suma: item.puntuacion,
          votos: 1,
          media: item.puntuacion,
        })
      }
    }

    const ordenado = Array.from(mapa.values()).sort((a, b) => {
      if (b.media !== a.media) return b.media - a.media
      return b.votos - a.votos
    })

    setFilas(ordenado)
    setLoading(false)
  }

  useEffect(() => {
    cargarRanking()
  }, [])

  const filasFiltradas =
    retoSeleccionado === 'todos'
      ? filas
      : filas.filter((f) => f.reto_id === retoSeleccionado)

  const obtenerTituloReto = (retoId: number) =>
    retos.find((r) => r.id === retoId)?.titulo ?? `Reto #${retoId}`

  const medalla = (pos: number) => {
    if (pos === 0) return '🥇'
    if (pos === 1) return '🥈'
    if (pos === 2) return '🥉'
    return `#${pos + 1}`
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-zinc-900">
      {/* Barra de navegación */}
      <nav className="border-b border-stone-200 bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-serif text-xl font-bold tracking-tight text-zinc-900 shrink-0">
            Proyecto versiones
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <Link
              href="/ranking"
              className="px-3 py-2 rounded-lg text-sm font-semibold text-zinc-900 bg-stone-100"
            >
              Ranking
            </Link>
            <Link
              href="/panel"
              className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-700 hover:bg-stone-100 transition"
            >
              Mi panel
            </Link>
            <Link
              href="/escribir"
              className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
            >
              Escribir relato
            </Link>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-12 space-y-8">
        {/* Cabecera */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-1">
              Clasificación comunitaria
            </p>
            <h1 className="font-serif text-3xl md:text-4xl font-bold text-zinc-900">
              Ranking de relatos
            </h1>
            <p className="text-sm text-zinc-600 mt-1">
              Ordenado por puntuación media obtenida y número de valoraciones completadas.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label htmlFor="filtro-reto" className="text-xs font-medium text-zinc-600">
              Reto:
            </label>
            <select
              id="filtro-reto"
              value={retoSeleccionado}
              onChange={(e) =>
                setRetoSeleccionado(e.target.value === 'todos' ? 'todos' : Number(e.target.value))
              }
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-zinc-800 focus:outline-none focus:ring-2 focus:ring-zinc-900"
            >
              <option value="todos">Todos los retos</option>
              {retos.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.titulo}
                </option>
              ))}
            </select>
          </div>
        </header>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Tabla de clasificación */}
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center text-sm text-zinc-500">
              Calculando clasificación...
            </div>
          ) : filasFiltradas.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-zinc-600 font-medium">Aún no hay valoraciones completadas para mostrar.</p>
              <p className="text-xs text-zinc-500 max-w-md mx-auto">
                En cuanto los participantes empiecen a puntuar sus 5 relatos asignados desde su panel, las medias aparecerán aquí automáticamente.
              </p>
              <div className="pt-2">
                <Link
                  href="/panel"
                  className="inline-flex px-4 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
                >
                  Ir a mi panel
                </Link>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="py-3.5 px-6 font-semibold w-20">Pos.</th>
                    <th className="py-3.5 px-6 font-semibold">Relato</th>
                    <th className="py-3.5 px-6 font-semibold">Reto</th>
                    <th className="py-3.5 px-6 font-semibold text-center">Votos</th>
                    <th className="py-3.5 px-6 font-semibold text-right">Nota media</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {filasFiltradas.map((fila, idx) => (
                    <tr key={fila.relato_id} className="hover:bg-stone-50/70 transition">
                      <td className="py-4 px-6 font-semibold text-zinc-700 text-base">
                        {medalla(idx)}
                      </td>
                      <td className="py-4 px-6 font-serif font-bold text-zinc-900 text-base">
                        {fila.titulo}
                      </td>
                      <td className="py-4 px-6 text-zinc-600">
                        {obtenerTituloReto(fila.reto_id)}
                      </td>
                      <td className="py-4 px-6 text-center text-zinc-700">
                        <span className="inline-flex px-2.5 py-0.5 rounded-full bg-stone-100 text-xs font-medium">
                          {fila.votos} {fila.votos === 1 ? 'voto' : 'votos'}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <span className="font-bold text-amber-800 text-base">
                          {fila.media.toFixed(2)}
                        </span>
                        <span className="text-xs text-zinc-400"> / 10</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="p-5 bg-amber-50/70 border border-amber-200 rounded-2xl text-xs text-amber-950/90 leading-relaxed">
          <strong>Nota sobre privacidad:</strong> Para que el ranking muestre los títulos de los relatos con valoraciones completadas a cualquier visitante, recuerda que en Supabase debe existir una política RLS de lectura pública en `relatos` (o usar una vista pública que oculte el contenido completo durante la fase de votación).
        </div>
      </main>

      <footer className="border-t border-stone-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Proyecto versiones</p>
          <p className="text-zinc-400">Relatos semanales de hasta 700 palabras</p>
        </div>
      </footer>
    </div>
  )
}