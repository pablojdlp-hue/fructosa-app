import { nivelVisible, normalizar, singular, type Alimento, type Nivel, type Valoraciones } from './alimentos'

export interface Hallazgo {
  nombre: string
  nivel: Nivel | null
  motivo: string
  /** Alimento de la tabla del que sale el nivel; se puede repuntuar. */
  id?: string
  /** Puesto que ocupa en la lista, empezando por 1. */
  puesto: number
}

export interface Analisis {
  nivel: Nivel | null
  hallazgos: Hallazgo[]
  /** Ingredientes que la app no sabe valorar. */
  desconocidos: string[]
  total: number
}

interface Regla {
  patron: RegExp
  /** null: no se sabe. undefined: inofensivo, no se enseña. */
  nivel?: Nivel | null
  nombre?: string
  motivo?: string
  id?: string
  azucar?: boolean
}

const POLIOL = 'Es un poliol: se absorbe mal y empeora la absorción de la fructosa.'
const FRUCTANOS = 'Contiene fructanos, cadenas de fructosa que suelen fermentar.'
const poliol = (nombre: string, patron: RegExp): Regla => ({ patron, nombre, nivel: 4, id: normalizar(nombre), motivo: POLIOL })

// El orden importa: lo que reconoce una regla ya no lo ve la siguiente. El texto llega sin tildes ni signos.
const REGLAS: Regla[] = [
  {
    patron: /\b(jarabe de (glucosa (y |de )?fructosa|fructosa( (y |de )?glucosa)?|maiz( (alto|rico) en fructosa| de alta fructosa)?)|isoglucosa|fructosa)\b/g,
    nombre: 'Fructosa o jarabe con fructosa', nivel: 4, id: 'fructosa-pura', azucar: true, motivo: 'Es fructosa añadida.',
  },
  poliol('Sorbitol', /\b(sorbitol\w*|e420[iv]*)\b/g),
  poliol('Manitol', /\b(manitol|e421)\b/g),
  poliol('Isomalt', /\b(isomalt\w*|e953)\b/g),
  poliol('Maltitol', /\b((jarabe de )?maltitol|e965[iv]*)\b/g),
  poliol('Lactitol', /\b(lactitol|e966)\b/g),
  poliol('Xilitol', /\b(xilitol|e967)\b/g),
  { patron: /\b(polialcohol\w*|polioles|poliglicitol\w*|e964)\b/g, nombre: 'Polialcoholes', nivel: 4, motivo: POLIOL },
  {
    patron: /\b(inulina|oligofructosa|fructooligosacarid\w*|fos|(fibra|raiz|extracto)( de raiz)? de achicoria)\b/g,
    nombre: 'Inulina o fibra de achicoria', nivel: 3, motivo: FRUCTANOS,
  },
  {
    patron: /\b((zumo|jugo|pure|mosto|concentrado)( concentrado)? de (zumo de )?(manzana|pera|uva|datil|fruta)s?( concentrado)?|mosto)\b/g,
    nombre: 'Zumo o concentrado de fruta', nivel: 4, azucar: true, motivo: 'Endulza con los azúcares de la fruta, ricos en fructosa.',
  },
  { patron: /\b((sirope|jarabe|nectar) de )?agave\b/g, nombre: 'Agave', nivel: 4, id: 'jarabe-de-agave', azucar: true, motivo: 'Es casi todo fructosa.' },
  { patron: /\b(jarabe de arce|sirope( de \w+)?)\b/g, nombre: 'Sirope', nivel: 4, azucar: true, motivo: 'Es un azúcar concentrado que contiene fructosa.' },
  {
    patron: /\b((harina|semola)( integral)? de )?trigo( duro| blando| integral)*\b(?! sarraceno)/g,
    nombre: 'Trigo', nivel: 2, id: 'harina', motivo: 'El trigo contiene fructanos. Se usa el nivel de «Harina».',
  },
  { patron: /\b(especias?|condimentos?)\b/g, nombre: 'Especias sin detallar', nivel: null, motivo: 'Pueden incluir ajo o cebolla y la etiqueta no lo dice.' },
  // Inofensivos en cuanto a fructosa. Los que faltan salen como desconocidos, nunca como buenos.
  { patron: /\blecitinas?( (de |\| )?(soja|soya|girasol|colza|huevo))*\b/g },
  { patron: /\b(aceites?|grasas?|mantecas?)( (vegetal|refinado|virgen|extra|parcialmente|hidrogenad[oa]|animal)(es|s)?)*( de (\w+)( (virgen|extra|refinado|alto oleico))*)?\b/g },
  { patron: /\b(girasol|palma|palmiste|colza|nabina|karite)\b/g },
  { patron: /\b(almidon(es)?|feculas?)( modificad[oa]s?)?( de \w+)?( modificad[oa]s?)?\b/g },
  { patron: /\b(maltodextrinas?|dextrinas?|dextrosa|(jarabe de )?glucosa|jarabe de arroz)\b/g },
  { patron: /\bvinagre\b(?! balsamico)( de \w+)?( de \w+)?/g },
  { patron: /\b(aromas?|aromatizantes?)( naturale?s?)?( de \w+)?( \w+ natural)?\b/g },
  { patron: /\b(carnes?|jamon|paleta|lomo|magro|tocino|panceta|papada)( de \w+)?\b/g },
  { patron: /\b(proteinas?|gluten)( de( la)? \w+)?\b/g },
  { patron: /\b(suero|lactosa|solidos lacteos|nata|mantequilla|cuajo|enzimas?|fermentos?|cultivos?)( (de leche|de mantequilla|lacticos?|lacteos?|en polvo))*\b/g },
  { patron: /\b(agua|sal|levaduras?|gelatina|huevos?|claras?|yemas?)( (marina|yodada|de mar|mineral|de panaderia|en polvo|pasteurizad[oa]s?|de huevo|entero|fresco))*\b/g },
  { patron: /\b(goma (guar|xantana|arabiga|garrofin|gellan|tragacanto|base)|pectinas?|carragenanos?|agar( agar)?|celulosa|metilcelulosa|alginato( de \w+)?)\b/g },
  { patron: /\b(aspartamo|acesulfamo?( k)?|sacarina|ciclamatos?|(glucosidos? de )?esteviol|stevia|eritritol)\b/g },
  { patron: /\b(acido|citratos?|lactatos?|sorbatos?|benzoatos?|nitritos?|nitratos?|ascorbatos?|(di|tri|poli)?fosfatos?|carbonatos?|bicarbonatos?|propionatos?|edta|sulfitos?|metabisulfito|glutamato|cloruro|hidroxido|sulfato)( (de )?(citric|ascorbic|lactic|malic|tartaric|acetic|fosforic|sorbic|benzoic|folic|calcic|calcio|sodic|sodio|disodi|trisodi|monosodi|potasi|amoni|magnesi)\w*)*\b/g },
  { patron: /\bvitaminas?( [a-k]\d{0,2})?\b|\b(calcio|hierro|zinc|magnesio|potasio|sodio|yodo|amonio|vainillina|cafeina|quinina|humo)\b/g },
  {
    patron: /\b(conservador(es)?|conservantes?|antioxidantes?|emulgentes?|emulsionantes?|estabilizantes?|estabilizador(es)?|espesantes?|gelificantes?|gasificantes?|colorantes?|acidulantes?|edulcorantes?|humectantes?|corrector(es)?( de( la)? acidez)?|potenciador(es)?( del sabor)?|antiaglomerantes?|secuestrantes?|agentes? de \w+)\b/g,
  },
  { patron: /\be\d{3,4}[a-z]{0,2}\b/g },
]

const RELLENO = new Set('de del la el en a al con por para sin o u y e contiene minimo maximo elaborado partir'.split(' '))
// Lo que puede acompañar a un ingrediente conocido sin cambiarlo.
const ADJETIVO =
  /^(fresc|cocid|crud|natural|enter|integral|desnatad|semidesnatad|pasteurizad|seleccionad|extra|virgen|deshidratad|congelad|molid|refinad|blanc|negr|roj|verde|tostad|frit|dur|fin|suave|curad|ahumad|triturad|picad|troc?e?ad|troz|rallad|pelad|escaldad|remojad|desgrasad|liquid|polvo|pasta|copo|grano|cerdo|vaca|vacuno|ternera|oveja|cabra|gallina|campera|cana|marin|yodad|ecologic|origen|espana|union|europea|variable|proporcion|total|concentrad|modificad|vegetal|animal|dulce|escurrid|magr|lactic|alimentari|clar|redond|larg|exprimid|carbonatad|incluyendo|maduracion|descremad|sodic|oleic|alto|producid|enzimatic|texturizad|hidrolizad)/
const clave = (texto: string) => normalizar(texto).split(' ').map(singular).join(' ')

function preparar(texto: string): string {
  let t = texto.replace(/-\s*\n\s*/g, '').replace(/\s+/g, ' ')
  const inicio = t.search(/ingredientes?\s*[:.]?/i)
  if (inicio >= 0) t = t.slice(inicio).replace(/^ingredientes?\s*[:.]?/i, '')
  t = t.replace(/(puede contener|contiene una fuente de|puede tener|trazas|informaci[oó]n nutricional|valor(es)? (energ[eé]tico|nutricional)|conservar en|cons[eé]rvese|consumir pref|peso neto)[\s\S]*/i, '')
  return t
    .replace(/\d+([.,]\d+)?\s*g (de \w+ )?(por|para) (cada )?100\s*g( de producto( terminado)?)?/gi, ' ')
    .replace(/[<>]?\s*\d+([.,]\d+)?\s*%/g, ' ')
    .replace(/\bE[\s-]*(\d{3,4})/gi, ' E$1')
    .split(/[,;.:()[\]{}•*]+/)
    .map(normalizar)
    .join(' | ')
    .replace(/\bsin (azucar(es)?|fructosa|edulcorantes?|gluten|lactosa)( anadid[oa]s?)?\b/g, ' ')
}

/** Lee una lista de ingredientes. Solo da verde si conoce todo lo que pone. */
export function analizar(
  texto: string,
  azucares: number | null,
  alimentos: Alimento[],
  valoraciones: Valoraciones,
): Analisis {
  const porId = new Map(alimentos.map((a) => [a.id, a]))
  const porNombre = new Map(alimentos.map((a) => [clave(a.nombre), a]))
  let t = preparar(texto)
  REGLAS.forEach((r, i) => {
    t = t.replace(r.patron, ` #${i} `)
  })
  const trozos = t.split(/\||\sy\s|\se\s/).map((x) => x.trim()).filter((x) => /[a-z]{2}|#/.test(x))

  const hallazgos = new Map<string, Hallazgo>()
  const desconocidos = new Set<string>()
  // Con tan poco azúcar en 100 g, la fructosa que aporta es mínima.
  const pocoAzucar = azucares !== null && azucares < 1

  const anotar = (h: Hallazgo, azucar: boolean) => {
    if (azucar && pocoAzucar && !(h.id && valoraciones[h.id]) && (h.nivel ?? 0) > 1)
      h = { ...h, nivel: 1, motivo: 'Lleva, pero el producto tiene menos de 1 g de azúcares por 100 g.' }
    if (!hallazgos.has(h.nombre)) hallazgos.set(h.nombre, h)
  }
  const anotarAlimento = (a: Alimento, puesto: number) =>
    anotar(
      {
        nombre: a.nombre,
        nivel: nivelVisible(a, valoraciones[a.id]),
        id: a.id,
        puesto,
        motivo: valoraciones[a.id] ? 'Según el nivel que le has puesto tú.' : 'Según la tabla de alimentos.',
      },
      a.tipo === 'Edulcorantes' && (a.fructosa ?? 0) > 0,
    )

  trozos.forEach((trozo, i) => {
    const puesto = i + 1
    let reconocido = false
    for (const [, n] of trozo.matchAll(/#(\d+)/g)) {
      reconocido = true
      const r = REGLAS[Number(n)]
      if (r.nivel === undefined) continue
      const propia = r.id && porId.has(r.id) ? valoraciones[r.id] : undefined
      anotar(
        {
          nombre: r.nombre!,
          nivel: propia?.nivel ?? r.nivel,
          motivo: r.motivo!,
          id: r.id && porId.has(r.id) ? r.id : undefined,
          puesto,
        },
        Boolean(r.azucar),
      )
    }
    // En lo que queda se buscan alimentos de la tabla, primero los nombres más largos.
    let palabras = trozo.replace(/#\d+/g, ' ').split(' ').filter(Boolean).map(singular)
    for (let largo = Math.min(palabras.length, 6); largo > 0; largo--)
      for (let j = 0; j + largo <= palabras.length; ) {
        const a = porNombre.get(palabras.slice(j, j + largo).join(' '))
        if (a) {
          reconocido = true
          anotarAlimento(a, puesto)
          palabras = [...palabras.slice(0, j), ...palabras.slice(j + largo)]
        } else j++
      }
    const raras = palabras.filter((p) => p.length > 2 && !RELLENO.has(p) && !ADJETIVO.test(p))
    if (raras.length) desconocidos.add(reconocido ? raras.join(' ') : trozo)
    else if (!reconocido && palabras.length > 1) desconocidos.add(trozo)
  })

  const lista = [...hallazgos.values()]
  const peor = Math.max(-1, ...lista.map((h) => h.nivel ?? -1)) as Nivel | -1
  const dudas = trozos.length === 0 || desconocidos.size > 0 || lista.some((h) => h.nivel === null) || (azucares ?? 0) > 5
  return {
    nivel: peor >= 2 ? (peor as Nivel) : dudas ? null : (Math.max(0, peor) as Nivel),
    hallazgos: lista
      .filter((h) => h.nivel !== 0)
      .sort((a, b) => (b.nivel ?? 1.5) - (a.nivel ?? 1.5) || a.puesto - b.puesto),
    desconocidos: [...desconocidos],
    total: trozos.length,
  }
}

/** Comprueba el dígito de control de un EAN-13, EAN-8 o UPC-A. */
export function codigoValido(codigo: string): boolean {
  if (!/^(\d{8}|\d{12,13})$/.test(codigo)) return false
  const suma = [...codigo].reverse().reduce((s, d, i) => s + Number(d) * (i % 2 ? 3 : 1), 0)
  return suma % 10 === 0
}
