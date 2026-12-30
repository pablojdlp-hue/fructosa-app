import { useEffect, useState } from 'react'
import { buscar, leerCopia, motivos, nivelVisible, type Alimento, type Nivel, type Valoracion } from './engine/alimentos'
import { ALIMENTOS, Semaforo, TEXTO, textoNivel } from './comun'
import { Escanear, Etiqueta, Producto } from './Escanear'
import { useValoraciones } from './valoraciones'

const NIVELES: Nivel[] = [0, 1, 2, 3, 4]
const MAXIMO = 60

const DIBUJO: Record<string, string> = {
  'Almidón/harinas': '🌾', Aves: '🍗', Bebidas: '🥤', Carnes: '🥩', Cereales: '🥣', 'Chocolate/dulces': '🍫',
  Edulcorantes: '🍬', Especias: '🌿', Fruta: '🧺', 'Frutos del mar': '🦐', 'Frutos secos': '🥜', Legumbres: '🫘',
  Lácteos: '🥛', Marisco: '🦪', Mayonesa: '🥚', Pasta: '🍝', Pescado: '🐟', 'Ralladuras Frutas': '🍋',
  Salsas: '🥫', 'Setas/Hongos': '🍄', Verdura: '🥦',
}

// Por la primera palabra del nombre, para que una pera no salga con el dibujo de una manzana.
const DIBUJO_PROPIO: Record<string, string> = {
  aguacate: '🥑', ajo: '🧄', arándanos: '🫐', berenjena: '🍆', cebolla: '🧅', cereza: '🍒', coco: '🥥', fresa: '🍓',
  huevo: '🥚', kiwi: '🥝', lechuga: '🥬', limón: '🍋', mandarina: '🍊', mango: '🥭', manzana: '🍎', melocotón: '🍑',
  melón: '🍈', miel: '🍯', naranja: '🍊', pan: '🍞', patata: '🥔', pepino: '🥒', pera: '🍐', pimiento: '🫑',
  piña: '🍍', plátano: '🍌', queso: '🧀', sandía: '🍉', tomate: '🍅', uva: '🍇', zanahoria: '🥕',
}

const dibujo = (a: Alimento) => DIBUJO_PROPIO[a.nombre.toLowerCase().split(' ')[0]] ?? DIBUJO[a.tipo] ?? '🍽️'

type Filtro = 'todos' | 'mios' | Nivel

const gramos = (n: number | null) => (n === null ? 'Sin dato' : `${n.toLocaleString('es')} g`)

function useRuta() {
  const [ruta, setRuta] = useState(location.hash)
  useEffect(() => {
    const cambio = () => setRuta(location.hash)
    addEventListener('hashchange', cambio)
    return () => removeEventListener('hashchange', cambio)
  }, [])
  return ruta
}

export function App() {
  const ruta = useRuta()
  const { valoraciones, valorar, guardar, fallo } = useValoraciones()
  const [texto, setTexto] = useState('')
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [, pantalla, dato] = ruta.split('/')
  const elegido = ALIMENTOS.find((a) => ruta === `#/alimento/${a.id}`)

  // Con llaves: scrollTo devuelve una promesa en navegadores nuevos y React la tomaría por limpieza.
  useEffect(() => {
    scrollTo(0, 0)
  }, [ruta])

  return (
    <>
      {fallo && (
        <p className="aviso" role="alert">
          No se ha podido guardar en este móvil. Si cierras la app, perderás el último cambio.
        </p>
      )}
      {elegido ? (
        <Ficha
          key={elegido.id}
          alimento={elegido}
          propia={valoraciones[elegido.id]}
          valorar={(v) => valorar(elegido.id, v)}
        />
      ) : pantalla === 'escanear' ? (
        <Escanear valoraciones={valoraciones} />
      ) : pantalla === 'producto' && dato ? (
        <Producto key={dato} codigo={dato} valoraciones={valoraciones} />
      ) : pantalla === 'etiqueta' ? (
        <Etiqueta key={dato} codigo={dato} valoraciones={valoraciones} />
      ) : (
        <Buscador {...{ texto, setTexto, filtro, setFiltro, valoraciones, guardar }} />
      )}
      <footer>
        Orientativo y solo para la <strong>malabsorción</strong> de fructosa. No sirve para la intolerancia hereditaria
        (IHF) ni sustituye a tu médico o dietista.
      </footer>
      <nav aria-label="Secciones">
        <a href="#/" aria-current={!pantalla || pantalla === 'alimento' ? 'page' : undefined}>
          <span aria-hidden="true">🔍</span> Buscar
        </a>
        <a href="#/escanear" aria-current={pantalla && pantalla !== 'alimento' ? 'page' : undefined}>
          <span aria-hidden="true">📷</span> Escanear
        </a>
      </nav>
    </>
  )
}

interface PropsBuscador {
  texto: string
  setTexto: (t: string) => void
  filtro: Filtro
  setFiltro: (f: Filtro) => void
  valoraciones: Record<string, Valoracion>
  guardar: (v: Record<string, Valoracion>) => void
}

function Buscador({ texto, setTexto, filtro, setFiltro, valoraciones, guardar }: PropsBuscador) {
  const encontrados = buscar(ALIMENTOS, texto).filter((a) => {
    if (filtro === 'todos') return true
    if (filtro === 'mios') return a.id in valoraciones
    return nivelVisible(a, valoraciones[a.id]) === filtro
  })
  const opciones: [Filtro, string][] = [
    ['todos', 'Todos'],
    ['mios', 'Mis niveles'],
    ...NIVELES.map((n): [Filtro, string] => [n, TEXTO[n]]),
  ]

  return (
    <>
      <header>
        <h1>¿Me sentará bien?</h1>
        <input
          type="search"
          value={texto}
          onChange={(e) => setTexto(e.target.value)}
          placeholder="Busca un alimento: pera, ajo…"
          aria-label="Buscar un alimento"
          autoComplete="off"
        />
      </header>
      <main>
        <div className="filtros" role="group" aria-label="Filtrar por nivel">
          {opciones.map(([f, nombre]) => (
            <button key={f} aria-pressed={filtro === f} onClick={() => setFiltro(f)}>
              {typeof f === 'number' && <Semaforo nivel={f} />}
              {nombre}
            </button>
          ))}
        </div>
        <p className="cuenta" role="status">
          {encontrados.length === 1 ? '1 alimento' : `${encontrados.length.toLocaleString('es')} alimentos`}
          {encontrados.length > MAXIMO && `. Se ven los ${MAXIMO} primeros: escribe para afinar.`}
        </p>
        {encontrados.length === 0 && (
          <p className="vacio">
            {filtro === 'mios' && !texto
              ? 'Aún no has cambiado ningún nivel. Abre un alimento y dinos cómo te sienta.'
              : filtro === 'todos'
                ? 'No está en la tabla. Eso no significa que sea seguro: prueba con otro nombre.'
                : 'No hay ninguno con este filtro. Prueba con «Todos».'}
          </p>
        )}
        <ul className="lista">
          {encontrados.slice(0, MAXIMO).map((a) => {
            const nivel = nivelVisible(a, valoraciones[a.id])
            return (
              <li key={a.id}>
                <a href={`#/alimento/${a.id}`}>
                  <span className="dibujo" aria-hidden="true">
                    {dibujo(a)}
                  </span>
                  <span className="nombre">
                    <strong>{a.nombre}</strong>
                    <small>
                      {nivel !== null && `Nivel ${nivel}: `}
                      {textoNivel(nivel)}
                      {valoraciones[a.id] ? ' · tu nivel' : a.duda && nivel !== null && ' · ⚠️ dudoso'}
                    </small>
                  </span>
                  <Semaforo nivel={nivel} />
                </a>
              </li>
            )
          })}
        </ul>
        <Copia {...{ valoraciones, guardar }} />
      </main>
    </>
  )
}

function Copia({ valoraciones, guardar }: Pick<PropsBuscador, 'valoraciones' | 'guardar'>) {
  const [mensaje, setMensaje] = useState('')
  const total = Object.keys(valoraciones).length

  const descargar = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(valoraciones, null, 2)], { type: 'application/json' }))
    Object.assign(document.createElement('a'), { href: url, download: 'mis-niveles-fructosa.json' }).click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  const recuperar = async (archivo?: File) => {
    if (!archivo) return
    const copia = leerCopia(await archivo.text())
    if (!copia) return setMensaje('Ese archivo no es una copia válida. No se ha cambiado nada.')
    guardar({ ...valoraciones, ...copia })
    setMensaje(`Copia recuperada. Niveles leídos: ${Object.keys(copia).length}.`)
  }

  return (
    <details className="copia">
      <summary>Copia de seguridad de mis niveles ({total})</summary>
      <p>Tus niveles solo están en este móvil. Guarda una copia para no perderlos.</p>
      <button onClick={descargar} disabled={total === 0}>
        Guardar copia
      </button>
      <label>
        Recuperar una copia
        <input
          type="file"
          accept="application/json,.json"
          onChange={(e) => {
            void recuperar(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      <p role="status">{mensaje}</p>
    </details>
  )
}

interface PropsFicha {
  alimento: Alimento
  propia?: Valoracion
  valorar: (v: Valoracion | null) => void
}

function Ficha({ alimento: a, propia, valorar }: PropsFicha) {
  const nivel = nivelVisible(a, propia)
  const original = a.niveles.fructosa
  return (
    <main className="ficha">
      <button className="volver" onClick={() => (history.length > 1 ? history.back() : (location.hash = '#/'))}>
        ← Volver
      </button>
      <section className={`veredicto n${nivel ?? 'x'}`}>
        <span className="dibujo" aria-hidden="true">
          {dibujo(a)}
        </span>
        <h1>{a.nombre}</h1>
        <p className="grande">{textoNivel(nivel)}</p>
        <p>
          {nivel !== null && `Nivel ${nivel} de 4 · `}
          {propia ? `Puesto por ti. En la tabla: ${original ?? 'sin dato'}` : nivel !== null ? 'Según la tabla' : 'No lo des por seguro'}
        </p>
      </section>

      {a.duda && (
        <p className="duda">
          <strong>⚠️ Dato dudoso.</strong> {a.duda} La tabla le da un {original}. Ve con cuidado.
        </p>
      )}

      <section>
        <h2>Por qué</h2>
        <ul>
          {motivos(a).map((m) => (
            <li key={m}>{m}</li>
          ))}
        </ul>
        <dl>
          {(['fructosa', 'glucosa', 'sorbitol', 'hidratos'] as const).map((c) => (
            <div key={c}>
              <dt>{c}</dt>
              <dd>{gramos(a[c])}</dd>
            </div>
          ))}
        </dl>
        <small>Por cada 100 g de alimento.</small>
      </section>

      <section>
        <h2>¿Cómo te sienta a ti?</h2>
        <p>Si no te sienta como dice el número, pon el tuyo. Será el que use la app.</p>
        <div className="escala" role="group" aria-label="Tu nivel">
          {NIVELES.map((n) => (
            <button
              key={n}
              className={`n${n}`}
              aria-pressed={propia?.nivel === n}
              onClick={() => valorar({ nivel: n, nota: propia?.nota ?? '' })}
            >
              <b>{n}</b>
              {TEXTO[n]}
            </button>
          ))}
        </div>
        {propia && (
          <>
            <label className="nota">
              Nota (opcional)
              <textarea
                rows={2}
                value={propia.nota}
                placeholder="Media pieza bien, una entera no…"
                onChange={(e) => valorar({ ...propia, nota: e.target.value })}
              />
            </label>
            <button className="quitar" onClick={() => valorar(null)}>
              Quitar mi nivel{propia.nota && ' y mi nota'}
            </button>
          </>
        )}
      </section>
    </main>
  )
}
