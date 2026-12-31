// Cambia esta fecha por el día y hora exactos en los que quieres abrir la Edición #1
// Formato: AAAA-MM-DDTHH:mm:ss+01:00 (hora peninsular de España en invierno; +02:00 en verano)
export const FECHA_APERTURA_ISO = '2027-01-15T18:00:00+01:00'
export const FECHA_APERTURA = new Date(FECHA_APERTURA_ISO)

export function estaAbierto(): boolean {
  return Date.now() >= FECHA_APERTURA.getTime()
}