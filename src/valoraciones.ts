import { useState } from 'react'
import { leerCopia, type Valoracion, type Valoraciones } from './engine/alimentos'

const CLAVE = 'fructosa-valoraciones'

function cargar(): Valoraciones {
  try {
    return leerCopia(localStorage.getItem(CLAVE) ?? '{}') ?? {}
  } catch {
    return {}
  }
}

export function useValoraciones() {
  const [valoraciones, setValoraciones] = useState(cargar)
  const [fallo, setFallo] = useState(false)

  const guardar = (nuevas: Valoraciones) => {
    setValoraciones(nuevas)
    try {
      localStorage.setItem(CLAVE, JSON.stringify(nuevas))
      setFallo(false)
    } catch {
      setFallo(true)
    }
  }
  const valorar = (id: string, v: Valoracion | null) => {
    const { [id]: _, ...resto } = valoraciones
    guardar(v ? { ...resto, [id]: v } : resto)
  }
  return { valoraciones, valorar, guardar, fallo }
}
