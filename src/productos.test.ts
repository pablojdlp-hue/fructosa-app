import { expect, it } from 'vitest'
import { leerRespuesta } from './productos'

it('lee un producto y solo acepta ingredientes en español', () => {
  const product = { product_name: 'Crema', brands: 'Marca', lang: 'fr', ingredients_text: 'Sucre', nutriments: { sugars_100g: 56.3 } }
  expect(leerRespuesta({ status: 1, product })).toEqual({ nombre: 'Crema · Marca', ingredientes: '', azucares: 56.3 })
  expect(leerRespuesta({ status: 1, product: { ...product, ingredients_text_es: 'Azúcar' } })?.ingredientes).toBe('Azúcar')
  expect(leerRespuesta({ status: 1, product: { lang: 'es', ingredients_text: 'Sal' } })).toMatchObject({ ingredientes: 'Sal', azucares: null })
  expect(leerRespuesta({ status: 0 })).toBeNull()
})
