'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { FECHA_APERTURA } from '../lib/config'

function calcularRestante() {
  const diff = FECHA_APERTURA.getTime() - Date.now()
  if (diff <= 0) return null

  const dias = Math.floor(diff / (1000 * 60 * 60 * 24))
  const horas = Math.floor((diff / (1000 * 60 * 60)) % 24)
  const minutos = Math.floor((diff / (1000 * 60)) % 60)
  const segundos = Math.floor((diff / 1000) % 60)

  return { dias, horas, minutos, segundos }
}

export default function CuentaAtras() {
  const [restante, setRestante] = useState<ReturnType<typeof calcularRestante>>(null)
  const [montado, setMontado] = useState(false)

  useEffect(() => {
    setMontado(true)
    setRestante(calcularRestante())
    const timer = setInterval(() => {
      setRestante(calcularRestante())
    }, 1000)
    return () => clearInterval(timer)
  }, [])

  if (!montado || !restante) return null

  return (
    <section className="w-full max-w-2xl mx-auto bg-zinc-900 text-white rounded-2xl p-6 sm:p-8 text-center shadow-sm">
      <p className="text-xs uppercase tracking-widest text-zinc-400 mb-2">
        Edición #1 · Próxima apertura
      </p>
      <h2 className="text-2xl sm:text-3xl font-bold mb-2">
        La temática se desbloquea pronto
      </h2>
      <p className="text-sm text-zinc-300 mb-6">
        El botón de escribir se activará automáticamente cuando el contador llegue a cero.
        Mientras tanto, puedes crear tu cuenta y reservar tu seudónimo.
      </p>

      <div className="grid grid-cols-4 gap-3 max-w-md mx-auto mb-6">
        {[
          { label: 'Días', valor: restante.dias },
          { label: 'Horas', valor: restante.horas },
          { label: 'Min', valor: restante.minutos },
          { label: 'Seg', valor: restante.segundos },
        ].map((item) => (
          <div key={item.label} className="bg-zinc-800 rounded-xl py-3 px-2 border border-zinc-700">
            <div className="text-2xl sm:text-3xl font-bold tabular-nums">
              {String(item.valor).padStart(2, '0')}
            </div>
            <div className="text-[11px] uppercase tracking-wider text-zinc-400 mt-1">
              {item.label}
            </div>
          </div>
        ))}
      </div>

      <Link
        href="/login"
        className="inline-block bg-white text-zinc-900 font-semibold text-sm px-6 py-2.5 rounded-lg hover:bg-zinc-100 transition-colors"
      >
        Reservar mi seudónimo
      </Link>
    </section>
  )
}