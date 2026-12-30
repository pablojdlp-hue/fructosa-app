// Copia el lector de texto a public/ocr para no depender de servidores ajenos ni enviar las fotos fuera.
import { cpSync, mkdirSync } from 'node:fs'

const destino = 'public/ocr'
mkdirSync(destino, { recursive: true })
cpSync('node_modules/tesseract.js/dist/worker.min.js', `${destino}/worker.min.js`)
cpSync('node_modules/@tesseract.js-data/spa/4.0.0_best_int/spa.traineddata.gz', `${destino}/spa.traineddata.gz`)
for (const variante of ['-lstm', '-simd-lstm', '-relaxedsimd-lstm'])
  cpSync(`node_modules/tesseract.js-core/tesseract-core${variante}.wasm.js`, `${destino}/tesseract-core${variante}.wasm.js`)
