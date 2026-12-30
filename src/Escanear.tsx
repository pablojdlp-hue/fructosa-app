import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ALIMENTOS, Semaforo, textoNivel } from './comun'
import type { Valoraciones } from './engine/alimentos'
import { analizar, codigoValido } from './engine/etiqueta'
import { lectorDeCodigos, leerTexto } from './lectores'
import { consultar, guardarProducto, productosGuardados, type Producto as DatosProducto } from './productos'

interface Props {
  valoraciones: Valoraciones
}

const irAProducto = (codigo: string) => (location.hash = `#/producto/${codigo}`)

export function Escanear({ valoraciones }: Props) {
  const [abierta, setAbierta] = useState(false)
  const [codigo, setCodigo] = useState('')
  const [error, setError] = useState('')
  const recientes = Object.entries(productosGuardados()).reverse().slice(0, 20)

  const buscarCodigo = (e: FormEvent) => {
    e.preventDefault()
    const limpio = codigo.replace(/\D/g, '')
    if (codigoValido(limpio)) irAProducto(limpio)
    else setError('Ese código no es correcto. Revisa que estén todos los números.')
  }

  return (
    <main className="ficha">
      <h1>Escanear un producto</h1>
      {abierta ? (
        <Camara cerrar={() => setAbierta(false)} />
      ) : (
        <button className="principal" onClick={() => setAbierta(true)}>
          <span aria-hidden="true">📷</span> Escanear código de barras
        </button>
      )}
      <a className="principal secundario" href="#/etiqueta">
        <span aria-hidden="true">🏷️</span> Foto de los ingredientes
      </a>
      <form className="codigo" onSubmit={buscarCodigo}>
        <label className="campo">
          O escribe el código
          <input
            inputMode="numeric"
            autoComplete="off"
            value={codigo}
            onChange={(e) => {
              setCodigo(e.target.value)
              setError('')
            }}
          />
        </label>
        <button className="principal secundario">Buscar</button>
      </form>
      {error && (
        <p className="duda" role="alert">
          {error}
        </p>
      )}
      {recientes.length > 0 && (
        <>
          <h2>Últimos productos</h2>
          <ul className="lista" style={{ padding: 0 }}>
            {recientes.map(([id, p]) => {
              const { nivel } = analizar(p.ingredientes, p.azucares, ALIMENTOS, valoraciones)
              return (
                <li key={id}>
                  <a href={`#/producto/${id}`}>
                    <span className="nombre">
                      <strong>{p.nombre}</strong>
                      <small>
                        {nivel !== null && `Nivel ${nivel}: `}
                        {textoNivel(nivel)}
                      </small>
                    </span>
                    <Semaforo nivel={nivel} />
                  </a>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </main>
  )
}

function Camara({ cerrar }: { cerrar: () => void }) {
  const video = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    let viva = true
    let flujo: MediaStream | undefined
    const empezar = async () => {
      try {
        flujo = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        })
      } catch {
        if (viva) setError('No puedo usar la cámara. Da permiso en los ajustes del navegador o escribe el código.')
        return
      }
      if (!viva || !video.current) return flujo.getTracks().forEach((p) => p.stop())
      video.current.srcObject = flujo
      try {
        await video.current.play()
        const leer = await lectorDeCodigos()
        while (viva && video.current) {
          const codigo = await leer(video.current)
          if (codigo && viva) {
            navigator.vibrate?.(80)
            return void irAProducto(codigo)
          }
          await new Promise((r) => setTimeout(r, 120))
        }
      } catch {
        if (viva) setError('No se ha podido cargar el lector. La primera vez necesita internet. También puedes escribir el código.')
      }
    }
    void empezar()
    return () => {
      viva = false
      flujo?.getTracks().forEach((p) => p.stop())
    }
  }, [])

  return (
    <>
      {error ? (
        <p className="duda" role="alert">
          {error}
        </p>
      ) : (
        <>
          <div className="camara">
            <video ref={video} playsInline muted aria-label="Imagen de la cámara" />
          </div>
          <p role="status">Pon el código de barras dentro del recuadro.</p>
        </>
      )}
      <button className="principal secundario" onClick={cerrar}>
        Cerrar cámara
      </button>
    </>
  )
}

function Resultado({ texto, azucares, valoraciones }: Props & { texto: string; azucares: number | null }) {
  const { nivel, hallazgos, desconocidos, total } = analizar(texto, azucares, ALIMENTOS, valoraciones)
  return (
    <>
      <section className={`veredicto n${nivel ?? 'x'}`} role="status">
        <p className="grande">{nivel === null ? 'No estoy seguro' : textoNivel(nivel)}</p>
        <p>
          {nivel === null
            ? 'No he visto nada claramente malo, pero falta información.'
            : nivel >= 2
              ? `Nivel ${nivel} de 4, por su peor ingrediente`
              : `Nivel ${nivel} de 4 · Conozco todos los ingredientes`}
        </p>
      </section>
      <section>
        <h2>Por qué</h2>
        {hallazgos.length > 0 ? (
          <ul className="hallazgos">
            {hallazgos.map((h) => (
              <li key={h.nombre}>
                <Semaforo nivel={h.nivel} />
                <span>
                  <strong>{h.nombre}</strong>
                  <small>
                    {textoNivel(h.nivel)}. Puesto {h.puesto} de {total}. {h.motivo}{' '}
                    {h.id && <a href={`#/alimento/${h.id}`}>¿A ti te sienta distinto?</a>}
                  </small>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p>No he encontrado ingredientes problemáticos en la lista.</p>
        )}
        {desconocidos.length > 0 && (
          <p>
            <strong>No conozco:</strong> {desconocidos.join(', ')}.
          </p>
        )}
        {azucares !== null && (
          <p>
            <strong>Azúcares: {azucares.toLocaleString('es')} g por 100 g.</strong> La fructosa, suelta o dentro del azúcar,
            no puede pasar de esa cantidad.
          </p>
        )}
        <small>Los ingredientes van de más a menos cantidad: el puesto 1 es el que más hay.</small>
      </section>
    </>
  )
}

type Estado = 'cargando' | 'no-esta' | 'sin-conexion' | DatosProducto

export function Producto({ codigo, valoraciones }: Props & { codigo: string }) {
  const valido = codigoValido(codigo) || codigo.startsWith('foto-')
  const [estado, setEstado] = useState<Estado>(() => (valido ? (productosGuardados()[codigo] ?? 'cargando') : 'no-esta'))

  useEffect(() => {
    if (estado !== 'cargando') return
    let viva = true
    consultar(codigo).then(
      (p) => {
        if (!viva) return
        if (p?.ingredientes) guardarProducto(codigo, p)
        setEstado(p ?? 'no-esta')
      },
      () => viva && setEstado('sin-conexion'),
    )
    return () => {
      viva = false
    }
  }, [codigo, estado])

  const foto = (
    <a className="principal" href={`#/etiqueta/${codigo}`}>
      <span aria-hidden="true">🏷️</span> Foto de los ingredientes
    </a>
  )

  return (
    <main className="ficha">
      <a className="volver" href="#/escanear">
        ← Escanear otro
      </a>
      {estado === 'cargando' ? (
        <p role="status">Buscando el producto…</p>
      ) : estado === 'sin-conexion' ? (
        <>
          <h1>No he podido consultarlo</h1>
          <p>Puede ser la conexión. La foto de los ingredientes funciona sin internet si ya la has usado antes.</p>
          <button className="principal" onClick={() => setEstado('cargando')}>
            Reintentar
          </button>
          {foto}
        </>
      ) : estado === 'no-esta' ? (
        <>
          <h1>No tengo este producto</h1>
          <p>Haz una foto a la lista de ingredientes. La guardaré para la próxima vez.</p>
          {foto}
        </>
      ) : (
        <>
          <h1>{estado.nombre}</h1>
          {estado.ingredientes ? (
            <>
              <Resultado texto={estado.ingredientes} azucares={estado.azucares} valoraciones={valoraciones} />
              <section>
                <h2>Ingredientes</h2>
                <p>{estado.ingredientes}</p>
                <a href={`#/etiqueta/${codigo}`}>¿No coincide con el envase? Corregir</a>
              </section>
            </>
          ) : (
            <>
              <p>Está en Open Food Facts, pero sin los ingredientes en español.</p>
              {foto}
            </>
          )}
          {!estado.propio && (
            <small>
              Datos de{' '}
              <a href={`https://es.openfoodfacts.org/producto/${codigo}`} target="_blank" rel="noreferrer">
                Open Food Facts
              </a>{' '}
              (licencia ODbL). Los escriben voluntarios: comprueba el envase.
            </small>
          )}
        </>
      )}
    </main>
  )
}

export function Etiqueta({ codigo, valoraciones }: Props & { codigo?: string }) {
  const [previo] = useState(() => (codigo ? productosGuardados()[codigo] : undefined))
  const [texto, setTexto] = useState(previo?.ingredientes ?? '')
  const [nombre, setNombre] = useState(previo?.nombre ?? '')
  const [azucares, setAzucares] = useState(previo?.azucares?.toLocaleString('es') ?? '')
  const [avance, setAvance] = useState<number | null>(null)
  const [error, setError] = useState('')
  const gramos = /^\d+([.,]\d+)?$/.test(azucares.trim()) ? Number(azucares.replace(',', '.')) : null

  const leer = async (foto?: File) => {
    if (!foto) return
    setError('')
    setAvance(0)
    try {
      const leido = await leerTexto(foto, setAvance)
      if (leido) setTexto(leido)
      else setError('No he visto texto en la foto. Acércate más y busca buena luz.')
    } catch {
      setError('No he podido leer la foto. La primera vez necesita internet. También puedes escribir los ingredientes.')
    }
    setAvance(null)
  }
  const guardar = (e: FormEvent) => {
    e.preventDefault()
    const id = codigo ?? `foto-${Date.now()}`
    if (guardarProducto(id, { nombre: nombre.trim(), ingredientes: texto, azucares: gramos, propio: true })) irAProducto(id)
    else setError('No se ha podido guardar en este móvil.')
  }

  return (
    <main className="ficha">
      <a className="volver" href="#/escanear">
        ← Escanear otro
      </a>
      <h1>Ingredientes</h1>
      <p>Fotografía solo la lista de ingredientes, de cerca, recta y con buena luz. La foto no sale de tu móvil.</p>
      <label className="principal">
        <span aria-hidden="true">📷</span> {texto ? 'Repetir la foto' : 'Hacer o elegir foto'}
        <input
          className="oculto"
          type="file"
          accept="image/*"
          disabled={avance !== null}
          onChange={(e) => {
            void leer(e.target.files?.[0])
            e.target.value = ''
          }}
        />
      </label>
      {avance !== null && (
        <div role="status">
          Leyendo la etiqueta… La primera vez tarda más.
          <progress value={avance || undefined} />
        </div>
      )}
      {error && (
        <p className="duda" role="alert">
          {error}
        </p>
      )}
      <label className="campo">
        Revisa el texto y corrige lo que no coincida con el envase
        <textarea rows={6} value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Tomate, azúcar, sal…" />
      </label>
      <label className="campo">
        Azúcares por 100 g (opcional, está en la tabla nutricional)
        <input inputMode="decimal" value={azucares} onChange={(e) => setAzucares(e.target.value)} placeholder="Por ejemplo, 3,5" />
      </label>
      {texto.trim() && avance === null && (
        <>
          <Resultado texto={texto} azucares={gramos} valoraciones={valoraciones} />
          <form onSubmit={guardar} className="codigo">
            <label className="campo">
              Guardar como
              <input required value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Tomate frito" />
            </label>
            <button className="principal">Guardar</button>
          </form>
        </>
      )}
    </main>
  )
}
