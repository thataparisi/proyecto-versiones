import Link from 'next/link'
import { supabase } from '../lib/supabase'
import CuentaAtras from '../components/CuentaAtras'
import { estaAbierto } from '../lib/config'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const abierto = estaAbierto()

  const { data: retos, error } = abierto
    ? await supabase
        .from('retos')
        .select('*')
        .order('created_at', { ascending: false })
    : { data: null, error: null }

  const estiloEstado = (estado: string) => {
    switch (estado?.toLowerCase()) {
      case 'escritura':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200'
      case 'votacion':
      case 'votación':
        return 'bg-amber-50 text-amber-700 border-amber-200'
      default:
        return 'bg-zinc-100 text-zinc-600 border-zinc-200'
    }
  }

  return (
    <div className="min-h-screen flex flex-col bg-stone-50 text-zinc-900">
      {/* Barra de navegación */}
      <nav className="border-b border-stone-200 bg-white/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <Link href="/" className="font-serif text-xl font-bold tracking-tight text-zinc-900 shrink-0">
            Proyecto versiones
          </Link>
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
            <Link
              href="/ranking"
              className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-700 hover:bg-stone-100 transition"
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
              href="/login"
              className="px-3 py-2 rounded-lg text-sm font-medium text-zinc-600 hover:bg-stone-100 transition"
            >
              Entrar
            </Link>
            {abierto ? (
              <Link
                href="/escribir"
                className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
              >
                Escribir relato
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-4 py-2 rounded-lg bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
              >
                Reservar seudónimo
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Hero principal */}
      <header className="bg-white border-b border-stone-200">
        <div className="max-w-5xl mx-auto px-6 py-16 md:py-20 text-center">
          <span className="inline-block mb-4 px-3 py-1 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium uppercase tracking-wider">
            {abierto ? 'Comunidad de relato corto' : 'Próxima apertura · Edición #1'}
          </span>
          <h1 className="font-serif text-4xl md:text-5xl font-bold tracking-tight text-zinc-900 max-w-2xl mx-auto leading-tight">
            Una premisa cada semana. Hasta 700 palabras.
          </h1>
          <p className="mt-5 text-lg text-zinc-600 max-w-xl mx-auto leading-relaxed">
            Pon a prueba tu creatividad, lee 5 relatos al azar de otros participantes y recibe críticas constructivas para crecer como autor.
          </p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            {abierto ? (
              <Link
                href="/escribir"
                className="px-6 py-3 rounded-xl bg-zinc-900 text-white font-medium hover:bg-zinc-800 shadow-sm transition"
              >
                Participar en el reto actual
              </Link>
            ) : (
              <Link
                href="/login"
                className="px-6 py-3 rounded-xl bg-zinc-900 text-white font-medium hover:bg-zinc-800 shadow-sm transition"
              >
                Reservar mi seudónimo
              </Link>
            )}
            <a
              href="#retos-activos"
              className="px-6 py-3 rounded-xl border border-stone-300 bg-white text-zinc-800 font-medium hover:bg-stone-50 transition"
            >
              {abierto ? 'Ver retos' : 'Ver cuenta atrás'}
            </a>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-14 space-y-16">
        {/* Cómo funciona */}
        <section>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center font-serif font-bold text-zinc-800 mb-4">
                1
              </div>
              <h3 className="font-semibold text-zinc-900 mb-1">Escribe tu relato</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Sigue la premisa y las restricciones semanales sin pasarte del límite de 700 palabras.
              </p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center font-serif font-bold text-zinc-800 mb-4">
                2
              </div>
              <h3 className="font-semibold text-zinc-900 mb-1">Lee y valora 5 historias</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Al cerrar el plazo, recibirás 5 relatos aleatorios para puntuar y dejar una crítica constructiva.
              </p>
            </div>
            <div className="p-6 bg-white rounded-2xl border border-stone-200 shadow-sm">
              <div className="w-9 h-9 rounded-lg bg-stone-100 flex items-center justify-center font-serif font-bold text-zinc-800 mb-4">
                3
              </div>
              <h3 className="font-semibold text-zinc-900 mb-1">Descubre el ranking</h3>
              <p className="text-sm text-zinc-600 leading-relaxed">
                Consulta las puntuaciones medias, el feedback recibido y el progreso de la comunidad.
              </p>
            </div>
          </div>
        </section>

        {/* Listado de retos o Cuenta atrás + Recuadro lateral de derechos de autor */}
        <section id="retos-activos" className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          {/* Columna izquierda: Cuenta atrás (antes de la fecha) o Retos (cuando abre) */}
          <div className="lg:col-span-2 space-y-6">
            {!abierto ? (
              <CuentaAtras />
            ) : (
              <>
                <div>
                  <h2 className="font-serif text-2xl font-bold text-zinc-900">Retos activos y recientes</h2>
                  <p className="text-sm text-zinc-600 mt-1">Elige una convocatoria para leer las bases y empezar a escribir.</p>
                </div>

                {error && (
                  <p className="p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl text-sm">
                    Error de Supabase: {error.message}
                  </p>
                )}

                {!retos || retos.length === 0 ? (
                  <div className="p-10 bg-white rounded-2xl border border-dashed border-stone-300 text-center">
                    <p className="text-zinc-500">Aún no hay retos publicados. Vuelve pronto.</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-5">
                    {retos.map((reto: any) => (
                      <article
                        key={reto.id}
                        className="p-6 md:p-8 bg-white rounded-2xl border border-stone-200 shadow-sm hover:border-stone-300 transition flex flex-col sm:flex-row sm:items-center justify-between gap-6"
                      >
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <span
                              className={`text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full border ${estiloEstado(reto.estado)}`}
                            >
                              Fase: {reto.estado}
                            </span>
                            <span className="text-xs text-zinc-500">Máximo 700 palabras</span>
                          </div>
                          <h3 className="font-serif text-2xl font-bold text-zinc-900">
                            {reto.titulo}
                          </h3>
                          <p className="text-zinc-600 text-sm leading-relaxed">
                            {reto.reglas}
                          </p>
                        </div>

                        <div className="shrink-0">
                          <Link
                            href="/escribir"
                            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-zinc-900 text-white text-sm font-medium hover:bg-zinc-800 transition"
                          >
                            Escribir relato →
                          </Link>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>

          {/* Columna derecha: Recuadro lateral destacado (Disclaimer Derechos de Autor) */}
          <aside className="lg:sticky lg:top-24">
            <div className="p-6 bg-amber-50 border-2 border-amber-200 rounded-2xl shadow-sm space-y-3">
              <div className="flex items-center gap-2 text-amber-900">
                <span className="inline-flex items-center justify-center w-7 h-7 rounded-full bg-amber-200/70 text-sm font-bold">
                  ©
                </span>
                <h3 className="font-serif font-bold text-lg">Derechos de autor</h3>
              </div>
              <p className="text-sm text-amber-950/90 leading-relaxed">
                <strong>Tu obra es siempre tuya.</strong> Todos los derechos de autor y propiedad intelectual de los relatos, títulos y textos enviados pertenecen exclusivamente a cada escritor.
              </p>
              <p className="text-xs text-amber-900/80 leading-relaxed pt-2 border-t border-amber-200/80">
                Al participar en un reto, solo autorizas su lectura y valoración dentro de la dinámica semanal de la plataforma. Podrás retirar o republicar tu texto en cualquier otro lugar cuando quieras.
              </p>
            </div>
          </aside>
        </section>
      </main>

      {/* Pie de página */}
      <footer className="border-t border-stone-200 bg-white mt-12">
        <div className="max-w-6xl mx-auto px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-zinc-500">
          <p>© {new Date().getFullYear()} Proyecto versiones</p>
          <p className="text-zinc-400">Relatos semanales de hasta 700 palabras</p>
        </div>
      </footer>
    </div>
  )
}
