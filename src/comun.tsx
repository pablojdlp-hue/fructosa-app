import datos from './data/alimentos.json'
import type { Alimento, Nivel } from './engine/alimentos'

export const ALIMENTOS = datos as Alimento[]
export const TEXTO = ['Libre', 'Suele sentar bien', 'Con moderación', 'Poco y con cuidado', 'Evitar']

export const textoNivel = (n: Nivel | null) => (n === null ? 'Sin dato fiable' : TEXTO[n])

export function Semaforo({ nivel }: { nivel: Nivel | null }) {
  return (
    <span className={`semaforo n${nivel ?? 'x'}`} aria-hidden="true">
      {nivel ?? '?'}
    </span>
  )
}
