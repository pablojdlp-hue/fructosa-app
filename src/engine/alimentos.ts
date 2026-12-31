export type Nivel = 0 | 1 | 2 | 3 | 4

export interface Alimento {
  id: string
  nombre: string
  tipo: string
  hidratos: number | null
  fructosa: number | null
  glucosa: number | null
  sorbitol: number | null
  niveles: { fructosa: Nivel | null }
  /** Por qué el nivel de la tabla no es de fiar. */
  duda?: string
}

export interface Valoracion {
  nivel: Nivel
  nota: string
}

export type Valoraciones = Record<string, Valoracion>

/** El nivel que se enseña: manda el del usuario; un verde dudoso se queda sin dato. */
export function nivelVisible(a: Alimento, propia?: Valoracion): Nivel | null {
  if (propia) return propia.nivel
  const nivel = a.niveles.fructosa
  if (a.duda && nivel !== null && nivel <= 1) return null
  return nivel
}

export function normalizar(texto: string): string {
  return texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
}

// Sin (?<=…): los iPhone con iOS anterior a 16.4 no lo entienden y la app entera se queda en blanco.
export const singular = (p: string) => (p.length > 3 ? p.replace(/([^aeiou])es$|s$/, '$1') : p)

/** Todas las palabras buscadas deben aparecer; primero los nombres que empiezan por lo escrito. */
export function buscar(alimentos: Alimento[], texto: string): Alimento[] {
  const palabras = normalizar(texto).split(' ').filter(Boolean).map(singular)
  if (!palabras.length) return alimentos
  const puntos = (a: Alimento) => {
    const enNombre = normalizar(a.nombre).split(' ')
    if (!palabras.every((p) => enNombre.some((n) => n.startsWith(p)))) return null
    if (enNombre.length === palabras.length && singular(enNombre[0]) === palabras[0]) return 0
    return enNombre[0].startsWith(palabras[0]) ? 1 : 2
  }
  return alimentos
    .map((a) => ({ a, p: puntos(a) }))
    .filter((x): x is { a: Alimento; p: number } => x.p !== null)
    .sort((x, y) => x.p - y.p || x.a.nombre.length - y.a.nombre.length || x.a.nombre.localeCompare(y.a.nombre, 'es'))
    .map((x) => x.a)
}

/** Explica con los datos de la tabla por qué el alimento tiene ese nivel. */
export function motivos(a: Alimento): string[] {
  const lista: string[] = []
  const { fructosa, glucosa, sorbitol } = a
  const nivel = a.niveles.fructosa
  if (fructosa === null) lista.push('La tabla no dice cuánta fructosa tiene.')
  else if (fructosa >= 3) lista.push('Tiene bastante fructosa.')
  else if (fructosa >= 1) lista.push('Tiene algo de fructosa.')
  else lista.push('Tiene poca o ninguna fructosa libre.')
  if (fructosa !== null && glucosa !== null && fructosa - glucosa > 0.5)
    lista.push('Tiene más fructosa que glucosa, y eso suele hacer que se absorba peor.')
  if (sorbitol) lista.push('Contiene sorbitol o un poliol parecido, que puede empeorar los síntomas.')
  if (nivel !== null && nivel >= 3 && fructosa !== null && fructosa < 1 && !sorbitol)
    lista.push('La tabla no explica su nivel alto. Puede deberse a otros componentes, como los fructanos.')
  return lista
}

/** Lee una copia de seguridad. Devuelve null si el archivo no es válido. */
export function leerCopia(texto: string): Valoraciones | null {
  try {
    const datos: unknown = JSON.parse(texto)
    if (typeof datos !== 'object' || datos === null || Array.isArray(datos)) return null
    const limpias: Valoraciones = {}
    for (const [id, v] of Object.entries(datos)) {
      if (typeof v !== 'object' || v === null || ![0, 1, 2, 3, 4].includes(v.nivel)) return null
      limpias[id] = { nivel: v.nivel, nota: typeof v.nota === 'string' ? v.nota : '' }
    }
    return limpias
  } catch {
    return null
  }
}
