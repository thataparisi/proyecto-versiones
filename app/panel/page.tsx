'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { supabase } from '../../lib/supabase'

interface Relato {
  id: number
  titulo: string
  contenido: string
  reto_id: number
  autor_id: string
  created_at: string
  retos?: {
    titulo: string
    estado: string
  } | null
}

interface Valoracion {
  id: number
  reto_id: number
  relato_id: number
  puntuacion: number | null
  critica: string | null
  completada: boolean
  relatos?: {
    id: number
    titulo: string
    contenido: string
    retos?: {
      titulo: string
      estado: string
    } | null
  } | null
}

interface ModalItem {
  valoracionId?: number
  reto_id: number
  relato_id: number
  titulo: string
  retoTitulo: string
  contenido: string
  puntuacionInicial: number
  criticaInicial: string
}

export default function PanelPage() {
  const router = useRouter()
  const [loading, setLoading] = useState(true)
  const [userId, setUserId] = useState<string | null>(null)
  const [userEmail, setUserEmail] = useState<string | null>(null)
  const [misRelatos, setMisRelatos] = useState<Relato[]>([])
  const [asignados, setAsignados] = useState<Valoracion[]>([])
  const [otrosRelatos, setOtrosRelatos] = useState<Relato[]>([])
  const [error, setError] = useState<string | null>(null)

  // Estado para el modal de lectura y votación
  const [seleccionado, setSeleccionado] = useState<ModalItem | null>(null)
  const [puntuacion, setPuntuacion] = useState<number>(8)
  const [critica, setCritica] = useState<string>('')
  const [guardando, setGuardando] = useState(false)
  const [mensajeOk, setMensajeOk] = useState<string | null>(null)

  const cargarDatos = async () => {
    setLoading(true)
    setError(null)

    const { data: userData, error: userError } = await supabase.auth.getUser()
    if (userError || !userData.user) {
      router.push('/login')
      return
    }

    const user = userData.user
    setUserId(user.id)
    setUserEmail(user.email ?? 'Escritor')

    // 1. Cargar mis relatos enviados
    const { data: relatosData, error: relatosError } = await supabase
      .from('relatos')
      .select('id, titulo, contenido, reto_id, autor_id, created_at, retos(titulo, estado)')
      .eq('autor_id', user.id)
      .order('created_at', { ascending: false })

    if (relatosError) {
      setError(`Error al cargar tus relatos: ${relatosError.message}`)
    } else {
      setMisRelatos((relatosData as unknown as Relato[]) || [])
    }

    // 2. Cargar mis valoraciones (asignadas + voluntarias que ya haya guardado)
    const { data: valData, error: valError } = await supabase
      .from('valoraciones')
      .select('id, reto_id, relato_id, puntuacion, critica, completada, relatos(id, titulo, contenido, retos(titulo, estado))')
      .eq('evaluador_id', user.id)
      .order('id', { ascending: true })

    let listaVal: Valoracion[] = []
    if (valError) {
      setError(`Error al cargar valoraciones: ${valError.message}`)
    } else {
      listaVal = (valData as unknown as Valoracion[]) || []
      setAsignados(listaVal)
    }

    // 3. Cargar el resto de relatos disponibles de otros autores para lectura libre
    const { data: todosData, error: todosError } = await supabase
      .from('relatos')
      .select('id, titulo, contenido, reto_id, autor_id, created_at, retos(titulo, estado)')
      .neq('autor_id', user.id)
      .order('created_at', { ascending: false })

    if (!todosError && todosData) {
      const idsYaEnLista = new Set(listaVal.map((v) => v.relato_id))
      const restantes = (todosData as unknown as Relato[]).filter((r) => !idsYaEnLista.has(r.id))
      setOtrosRelatos(restantes)
    }

    setLoading(false)
  }

  useEffect(() => {
    cargarDatos()
  }, [])

  const abrirDesdeValoracion = (val: Valoracion) => {
    setSeleccionado({
      valoracionId: val.id,
      reto_id: val.reto_id,
      relato_id: val.relato_id,
      titulo: val.relatos?.titulo ?? `Relato #${val.relato_id}`,
      retoTitulo: val.relatos?.retos?.titulo ?? `Reto #${val.reto_id}`,
      contenido: val.relatos?.contenido ?? 'No se pudo cargar el contenido del relato.',
      puntuacionInicial: val.puntuacion ?? 8,
      criticaInicial: val.critica ?? '',
    })
    setPuntuacion(val.puntuacion ?? 8)
    setCritica(val.critica ?? '')
    setMensajeOk(null)
  }

  const abrirRelatoLibre = (relato: Relato) => {
    setSeleccionado({
      reto_id: relato.reto_id,
      relato_id: relato.id,
      titulo: relato.titulo,
      retoTitulo: relato.retos?.titulo ?? `Reto #${relato.reto_id}`,
      contenido: relato.contenido,
      puntuacionInicial: 8,
      criticaInicial: '',
    })
    setPuntuacion(8)
    setCritica('')
    setMensajeOk(null)
  }

  const guardarValoracion = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!seleccionado || !userId) return

    setGuardando(true)
    setError(null)

    let saveError = null

    if (seleccionado.valoracionId) {
      // Ya existía (asignación o valoración previa): actualizamos
      const { error: updateError } = await supabase
        .from('valoraciones')
        .update({
          puntuacion,
          critica: critica.trim(),
          completada: true,
          updated_at: new Date().toISOString(),
        })
        .eq('id', seleccionado.valoracionId)
      saveError = updateError
    } else {
      // Es una valoración voluntaria nueva: insertamos
      const { error: insertError } = await supabase
        .from('valoraciones')
        .insert({
          reto_id: seleccionado.reto_id,
          relato_id: seleccionado.relato_id,
          evaluador_id: userId,
          puntuacion,
          critica: critica.trim(),
          completada: true,
        })
      saveError = insertError
    }

    setGuardando(false)

    if (saveError) {
      setError(`No se pudo guardar tu valoración: ${saveError.message}`)
      return
    }

    setMensajeOk('¡Valoración guardada correctamente!')
    await cargarDatos()
    setTimeout(() => {
      setSeleccionado(null)
      setMensajeOk(null)
    }, 800)
  }

  const cerrarSesion = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const objetivoObligatorio = 5
  const totalCompletados = asignados.filter((a) => a.completada).length
  const porcentaje = Math.min(100, Math.round((totalCompletados / objetivoObligatorio) * 100))

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center text-zinc-600">
        Cargando tu panel de escritor...
      </div>
    )
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-zinc-900">
      {/* Barra de navegación */}
      <nav className="border-b border-stone-200 bg-white sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-serif text-xl font-bold tracking-tight text-zinc-900">
            Proyecto versiones
          </Link>
          <div className="flex items-center gap-3">
            <Link
              href="/ranking"
              className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-700 hover:bg-stone-100 transition"
            >
              Ranking
            </Link>
            <Link
              href="/escribir"
              className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
            >
              Escribir relato
            </Link>
            <button
              onClick={cerrarSesion}
              className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-500 hover:text-zinc-900 hover:bg-stone-100 transition"
            >
              Salir
            </button>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 space-y-10">
        {/* Cabecera */}
        <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-1">
              Área personal
            </p>
            <h1 className="font-serif text-3xl font-bold text-zinc-900">Mi panel de escritor</h1>
            <p className="text-sm text-zinc-600 mt-1">Conectado como {userEmail}</p>
          </div>
          <Link
            href="/ranking"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-xl border border-stone-300 bg-white text-sm font-medium text-zinc-800 hover:bg-stone-100 transition"
          >
            Ver clasificación general →
          </Link>
        </header>

        {error && (
          <div className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
            {error}
          </div>
        )}

        {/* Tarjetas de resumen / progreso */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm">
            <p className="text-sm text-zinc-500 mb-1">Relatos enviados</p>
            <p className="font-serif text-3xl font-bold text-zinc-900">{misRelatos.length}</p>
          </div>

          <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm md:col-span-2">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm text-zinc-600 font-medium">Progreso mínimo obligatorio (5 relatos)</p>
              <span className="text-sm font-semibold text-zinc-900">
                {totalCompletados} / {objetivoObligatorio}
                {totalCompletados > objetivoObligatorio && (
                  <span className="ml-2 text-xs font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">
                    +{totalCompletados - objetivoObligatorio} extra
                  </span>
                )}
              </span>
            </div>
            <div className="w-full h-3 bg-stone-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-emerald-600 transition-all duration-300"
                style={{ width: `${porcentaje}%` }}
              />
            </div>
            <p className="text-xs text-zinc-500 mt-2">
              {totalCompletados >= objetivoObligatorio
                ? '¡Objetivo cumplido! Ya puedes seguir leyendo y valorando el resto de relatos si te apetece.'
                : 'Obligatorio valorar 5 relatos asignados. Además, puedes explorar y puntuar todos los demás abajo.'}
            </p>
          </div>
        </section>

        {/* Tabla de mis valoraciones (asignadas + voluntarias hechas) */}
        <section className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden">
          <div className="px-6 py-5 border-b border-stone-200">
            <h2 className="font-serif text-xl font-bold text-zinc-900">Mis relatos asignados y valorados</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Lee cada historia, puntúala del 1 al 10 y escribe tu crítica constructiva.
            </p>
          </div>

          {asignados.length === 0 ? (
            <div className="p-10 text-center text-sm text-zinc-500">
              Aún no tienes relatos asignados ni valoraciones realizadas. Puedes explorar otros relatos más abajo.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="bg-stone-50 border-b border-stone-200 text-xs uppercase tracking-wider text-zinc-500">
                    <th className="py-3.5 px-6 font-semibold">Relato</th>
                    <th className="py-3.5 px-6 font-semibold">Reto</th>
                    <th className="py-3.5 px-6 font-semibold">Estado</th>
                    <th className="py-3.5 px-6 font-semibold">Tu nota</th>
                    <th className="py-3.5 px-6 font-semibold text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-200">
                  {asignados.map((item) => (
                    <tr key={item.id} className="hover:bg-stone-50/70 transition">
                      <td className="py-4 px-6 font-medium text-zinc-900">
                        {item.relatos?.titulo ?? `Relato #${item.relato_id}`}
                      </td>
                      <td className="py-4 px-6 text-zinc-600">
                        {item.relatos?.retos?.titulo ?? `Reto #${item.reto_id}`}
                      </td>
                      <td className="py-4 px-6">
                        {item.completada ? (
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Valorado
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 text-amber-700 border border-amber-200">
                            Pendiente
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6 font-semibold text-zinc-900">
                        {item.puntuacion ? `${item.puntuacion} / 10` : '—'}
                      </td>
                      <td className="py-4 px-6 text-right">
                        <button
                          onClick={() => abrirDesdeValoracion(item)}
                          className="px-4 py-1.5 rounded-lg bg-zinc-900 text-white text-xs font-medium hover:bg-zinc-800 transition"
                        >
                          {item.completada ? 'Editar voto' : 'Leer y votar'}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Nueva sección: Explorar el resto de relatos */}
        <section className="space-y-4">
          <div>
            <h2 className="font-serif text-xl font-bold text-zinc-900">
              Explorar otros relatos del reto (opcional)
            </h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              Aunque tu obligación mínima es de 5, aquí puedes leer y valorar libremente el resto de historias publicadas por otros autores.
            </p>
          </div>

          {otrosRelatos.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-dashed border-stone-300 text-center text-sm text-zinc-500">
              No hay más relatos pendientes de explorar por ahora.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {otrosRelatos.map((relato) => (
                <article
                  key={relato.id}
                  className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm flex flex-col justify-between gap-4 hover:border-stone-300 transition"
                >
                  <div className="space-y-2">
                    <span className="inline-block text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-zinc-700">
                      {relato.retos?.titulo ?? `Reto #${relato.reto_id}`}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-zinc-900">{relato.titulo}</h3>
                    <p className="text-sm text-zinc-600 line-clamp-3 leading-relaxed">
                      {relato.contenido}
                    </p>
                  </div>
                  <button
                    onClick={() => abrirRelatoLibre(relato)}
                    className="w-full px-4 py-2 rounded-xl border border-stone-300 text-zinc-800 text-xs font-semibold hover:bg-zinc-900 hover:text-white hover:border-zinc-900 transition"
                  >
                    Leer y valorar (opcional)
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* Mis relatos enviados */}
        <section className="space-y-4">
          <h2 className="font-serif text-xl font-bold text-zinc-900">Mis relatos enviados</h2>

          {misRelatos.length === 0 ? (
            <div className="p-8 bg-white rounded-2xl border border-dashed border-stone-300 text-center space-y-3">
              <p className="text-sm text-zinc-500">Aún no has enviado ningún relato a los retos.</p>
              <Link
                href="/escribir"
                className="inline-flex px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
              >
                Escribir mi primer relato
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {misRelatos.map((relato) => (
                <article
                  key={relato.id}
                  className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm space-y-2"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-stone-100 text-zinc-700">
                      {relato.retos?.titulo ?? `Reto #${relato.reto_id}`}
                    </span>
                    <span className="text-xs text-zinc-400">
                      {new Date(relato.created_at).toLocaleDateString('es-ES')}
                    </span>
                  </div>
                  <h3 className="font-serif text-lg font-bold text-zinc-900">{relato.titulo}</h3>
                  <p className="text-sm text-zinc-600 line-clamp-3 leading-relaxed">
                    {relato.contenido}
                  </p>
                </article>
              ))}
            </div>
          )}
        </section>
      </main>

      {/* Modal para leer y votar */}
      {seleccionado && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-xl border border-stone-200">
            <div className="p-6 border-b border-stone-200 flex items-start justify-between gap-4 sticky top-0 bg-white">
              <div>
                <p className="text-xs text-amber-800 font-semibold uppercase tracking-wide">
                  {seleccionado.retoTitulo}
                </p>
                <h3 className="font-serif text-2xl font-bold text-zinc-900 mt-1">
                  {seleccionado.titulo}
                </h3>
              </div>
              <button
                onClick={() => setSeleccionado(null)}
                className="text-zinc-400 hover:text-zinc-800 text-2xl leading-none px-2"
                aria-label="Cerrar"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="prose prose-sm max-w-none text-zinc-800 whitespace-pre-wrap leading-relaxed font-serif bg-stone-50 p-5 rounded-xl border border-stone-200">
                {seleccionado.contenido}
              </div>

              <form onSubmit={guardarValoracion} className="space-y-4 border-t border-stone-200 pt-5">
                <div>
                  <label className="block text-sm font-medium text-zinc-900 mb-2">
                    Puntuación: <span className="font-bold text-amber-800">{puntuacion} / 10</span>
                  </label>
                  <input
                    type="range"
                    min={1}
                    max={10}
                    value={puntuacion}
                    onChange={(e) => setPuntuacion(Number(e.target.value))}
                    className="w-full accent-zinc-900"
                  />
                  <div className="flex justify-between text-xs text-zinc-400 mt-1">
                    <span>1 (Muy mejorable)</span>
                    <span>10 (Sobresaliente)</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-zinc-900 mb-1.5">
                    Crítica constructiva (qué te ha gustado y qué mejorarías)
                  </label>
                  <textarea
                    required
                    rows={4}
                    value={critica}
                    onChange={(e) => setCritica(e.target.value)}
                    placeholder="Escribe una valoración respetuosa y útil para el autor..."
                    className="w-full rounded-xl border border-stone-300 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900"
                  />
                </div>

                {mensajeOk && (
                  <p className="text-sm font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-4 py-2">
                    {mensajeOk}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setSeleccionado(null)}
                    className="px-4 py-2 rounded-xl border border-stone-300 text-sm font-medium text-zinc-700 hover:bg-stone-100"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={guardando}
                    className="px-5 py-2 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 disabled:opacity-50"
                  >
                    {guardando ? 'Guardando...' : 'Guardar valoración'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}