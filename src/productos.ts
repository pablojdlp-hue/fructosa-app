export interface Producto {
  nombre: string
  ingredientes: string
  /** Gramos de azúcares por 100 g. */
  azucares: number | null
  /** Lo ha escrito o corregido el usuario: manda sobre Open Food Facts. */
  propio?: boolean
}

const CLAVE = 'fructosa-productos'

export function productosGuardados(): Record<string, Producto> {
  try {
    const datos = JSON.parse(localStorage.getItem(CLAVE) ?? '{}')
    return typeof datos === 'object' && datos !== null ? datos : {}
  } catch {
    return {}
  }
}

/** Devuelve false si el móvil no deja guardar. El último guardado queda al final. */
export function guardarProducto(codigo: string, producto: Producto): boolean {
  const { [codigo]: _, ...resto } = productosGuardados()
  try {
    localStorage.setItem(CLAVE, JSON.stringify({ ...resto, [codigo]: producto }))
    return true
  } catch {
    return false
  }
}

/** null: no está en Open Food Facts. Lanza un error si no hay conexión. */
export async function consultar(codigo: string): Promise<Producto | null> {
  const campos = 'product_name,product_name_es,brands,lang,ingredients_text,ingredients_text_es,nutriments'
  const corte = new AbortController()
  setTimeout(() => corte.abort(), 15000)
  const r = await fetch(`https://world.openfoodfacts.org/api/v2/product/${codigo}?fields=${campos}`, { signal: corte.signal })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(`Open Food Facts: ${r.status}`)
  return leerRespuesta(await r.json())
}

export function leerRespuesta(datos: any): Producto | null {
  const p = datos?.product
  if (!p || datos.status === 0) return null
  const azucares = Number(p.nutriments?.sugars_100g ?? NaN)
  return {
    nombre: [p.product_name_es || p.product_name || 'Producto sin nombre', p.brands].filter(Boolean).join(' · '),
    // En otro idioma no se puede analizar: se pide la foto.
    ingredientes: p.ingredients_text_es || (p.lang === 'es' && p.ingredients_text) || '',
    azucares: Number.isFinite(azucares) ? Math.round(azucares * 10) / 10 : null,
  }
}
