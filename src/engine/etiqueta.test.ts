import { describe, expect, it } from 'vitest'
import datos from '../data/alimentos.json'
import type { Alimento, Valoraciones } from './alimentos'
import { analizar, codigoValido } from './etiqueta'

const ver = (t: string, azucares: number | null = null, v: Valoraciones = {}) =>
  analizar(t, azucares, datos as Alimento[], v)
const nombres = (t: string) => ver(t).hallazgos.map((h) => h.nombre)

describe('analizar', () => {
  it.each([
    ['Tomate, jarabe de glucosa y fructosa, sal', 'Fructosa o jarabe con fructosa'],
    ['Agua, JARABE DE GLUCOSA-FRUCTOSA, ácido cítrico', 'Fructosa o jarabe con fructosa'],
    ['Edulcorantes (E-420, sucralosa)', 'Sorbitol'],
    ['edulcorante: E 965', 'Maltitol'],
    ['Leche, inulina, fermentos lácticos', 'Inulina o fibra de achicoria'],
    ['Avena, miel (3%)', 'Miel'],
    ['Agua, zumo de manzana concentrado', 'Zumo o concentrado de fruta'],
    ['Garbanzos, ajo en polvo, sal', 'Ajo en polvo'],
  ])('%s → %s', (texto, esperado) => {
    expect(nombres(texto)).toContain(esperado)
    expect(ver(texto).nivel).toBeGreaterThanOrEqual(3)
  })

  it('no confunde glucosa, almidón de maíz ni aceite de coco con problemas', () => {
    const r = ver('Agua, jarabe de glucosa, almidón modificado de maíz, aceite de coco, emulgente: lecitinas (SOJA), sal')
    expect(r).toMatchObject({ nivel: 0, hallazgos: [], desconocidos: [] })
  })

  it('no da verde si hay algo que no conoce, está vacío o tiene azúcares sin explicar', () => {
    expect(ver('Agua, sal, extracto de zorblax').nivel).toBeNull()
    expect(ver('Agua, sal, extracto de zorblax').desconocidos).toEqual(['extracto de zorblax'])
    expect(ver('Agua, sal, especias').nivel).toBeNull()
    expect(ver('').nivel).toBeNull()
    expect(ver('Leche, sal', 20).nivel).toBeNull()
  })

  it('con menos de 1 g de azúcares, el azúcar apenas cuenta, pero los polioles y el ajo sí', () => {
    const jamon = 'Jamón de cerdo (85%), agua, sal, azúcar, conservador (E-250)'
    expect(ver(jamon).nivel).toBe(4)
    expect(ver(jamon, 0.8).nivel).toBe(1)
    expect(ver('Agua, sorbitol', 0).nivel).toBe(4)
    expect(ver('Agua, ajo', 0.2).nivel).toBe(4)
  })

  it('usa el nivel que ha puesto el usuario', () => {
    expect(ver('Leche, azúcar').nivel).toBe(4)
    expect(ver('Leche, azúcar', 10, { azucar: { nivel: 2, nota: '' } }).nivel).toBe(2)
    expect(ver('Agua, sorbitol', null, { sorbitol: { nivel: 3, nota: '' } }).nivel).toBe(3)
  })

  it('solo mira la lista: ni lo de antes, ni trazas, ni «sin azúcares»', () => {
    const r = ver('Con miel y manzana\nINGREDIENTES: Leche, sal. Sin azúcares añadidos. Puede\ncontener trazas de soja y miel')
    expect(r).toMatchObject({ nivel: 0, hallazgos: [], desconocidos: [] })
  })

  it('no se traga ingredientes si la foto pierde las comas', () => {
    expect(nombres('Agua ácido cítrico azúcar sal')).toContain('Azúcar')
    expect(nombres('goma guar sorbitol carbonato de sodio miel')).toEqual(expect.arrayContaining(['Sorbitol', 'Miel']))
    expect(nombres('almidón de maíz ajo vinagre de vino cebolla')).toEqual(expect.arrayContaining(['Ajo', 'Cebolla']))
  })

  it('une palabras cortadas al final de la línea y dice el puesto', () => {
    expect(ver('Agua, jarabe de glu-\ncosa y fruc-\ntosa').hallazgos[0]).toMatchObject({ nivel: 4, puesto: 2 })
  })
})

it('comprueba el dígito de control', () => {
  expect(codigoValido('3017620422003')).toBe(true)
  expect(codigoValido('3017620422004')).toBe(false)
  expect(codigoValido('96385074')).toBe(true)
  expect(codigoValido('abc')).toBe(false)
})
