import { codigoValido } from './engine/etiqueta'

/** Prepara el lector de códigos. Se carga solo al abrir la cámara. */
export async function lectorDeCodigos() {
  const [{ prepareZXingModule, readBarcodes }, wasm] = await Promise.all([
    import('zxing-wasm/reader'),
    import('zxing-wasm/reader/zxing_reader.wasm?url'),
  ])
  await prepareZXingModule({ overrides: { locateFile: () => wasm.default }, fireImmediately: true })
  const lienzo = document.createElement('canvas')
  const ctx = lienzo.getContext('2d', { willReadFrequently: true })!

  return async (video: HTMLVideoElement): Promise<string | null> => {
    if (!video.videoWidth) return null
    lienzo.width = video.videoWidth
    lienzo.height = video.videoHeight
    ctx.drawImage(video, 0, 0)
    const vistos = await readBarcodes(ctx.getImageData(0, 0, lienzo.width, lienzo.height), {
      formats: ['EAN13', 'EAN8', 'UPCA'],
      maxNumberOfSymbols: 1,
    })
    const codigo = vistos[0]?.text ?? ''
    return codigoValido(codigo) ? codigo : null
  }
}

/** Lee el texto de una foto dentro del propio móvil. */
export async function leerTexto(foto: File, avance: (parte: number) => void): Promise<string> {
  const { createWorker, OEM } = await import('tesseract.js')
  const base = new URL('ocr', document.baseURI).href
  const imagen = await reducir(foto)
  const lector = await createWorker('spa', OEM.LSTM_ONLY, {
    workerPath: `${base}/worker.min.js`,
    corePath: base,
    langPath: base,
    workerBlobURL: false,
    logger: (m) => m.status === 'recognizing text' && avance(m.progress),
  })
  try {
    return (await lector.recognize(imagen)).data.text.trim()
  } finally {
    await lector.terminate()
  }
}

/** Las fotos del móvil son enormes: más pequeñas se leen antes y no agotan la memoria. */
async function reducir(foto: File): Promise<HTMLCanvasElement> {
  const mapa = await createImageBitmap(foto)
  const escala = Math.min(1, 2200 / Math.max(mapa.width, mapa.height))
  const lienzo = document.createElement('canvas')
  lienzo.width = Math.round(mapa.width * escala)
  lienzo.height = Math.round(mapa.height * escala)
  lienzo.getContext('2d')!.drawImage(mapa, 0, 0, lienzo.width, lienzo.height)
  mapa.close()
  return lienzo
}
