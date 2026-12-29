import { describe, expect, it } from 'vitest'
import datos from '../data/alimentos.json'
import { buscar, leerCopia, motivos, nivelVisible, type Alimento } from './alimentos'

const alimentos = datos as Alimento[]
const uno = (id: string) => alimentos.find((a) => a.id === id)!
const primeros = (t: string) => buscar(alimentos, t).slice(0, 5).map((a) => a.nombre)

describe('datos', () => {
  it('no repite identificadores y todos los niveles son válidos', () => {
    expect(new Set(alimentos.map((a) => a.id)).size).toBe(alimentos.length)
    for (const a of alimentos) expect([null, 0, 1, 2, 3, 4]).toContain(a.niveles.fructosa)
  })
  it('nunca enseña en verde un alimento con fructosa o sorbitol', () => {
    const malos = alimentos.filter((a) => {
      const n = nivelVisible(a)
      return n !== null && n <= 1 && ((a.fructosa ?? 0) >= 1 || (a.sorbitol ?? 0) >= 0.5)
    })
    expect(malos.map((a) => a.nombre)).toEqual([])
    expect(nivelVisible(uno('isomalt'))).toBeNull()
    expect(nivelVisible(uno('jarabe-de-arce'))).toBeNull()
  })
})

describe('buscar', () => {
  it('ignora tildes, mayúsculas y plurales', () => {
    expect(primeros('PLATANO')[0]).toBe('Plátano')
    expect(primeros('tomates')[0]).toBe('Tomate')
    expect(primeros('limones')[0]).toMatch(/^Lim/)
    expect(primeros('nueces')).not.toEqual([])
  })
  it('pone primero el alimento simple y admite varias palabras', () => {
    expect(primeros('ajo')[0]).toBe('Ajo')
    expect(primeros('polvo ajo')).toContain('Ajo en polvo')
    expect(buscar(alimentos, 'xyzxyz')).toEqual([])
  })
})

describe('valoración propia', () => {
  it('manda sobre la tabla, también en los dudosos', () => {
    expect(nivelVisible(uno('manzana'))).toBe(3)
    expect(nivelVisible(uno('manzana'), { nivel: 1, nota: '' })).toBe(1)
    expect(nivelVisible(uno('isomalt'), { nivel: 4, nota: '' })).toBe(4)
  })
})

it('explica el nivel alto del ajo sin culpar a la fructosa', () => {
  expect(motivos(uno('ajo')).join(' ')).toContain('fructanos')
})

it('rechaza copias de seguridad que no valen', () => {
  expect(leerCopia('hola')).toBeNull()
  expect(leerCopia('[]')).toBeNull()
  expect(leerCopia('{"ajo":{"nivel":9}}')).toBeNull()
  expect(leerCopia('{"ajo":{"nivel":2,"nota":"poco"}}')).toEqual({ ajo: { nivel: 2, nota: 'poco' } })
})
