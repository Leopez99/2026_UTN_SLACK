/*
Extraccion del color dominante de una imagen (data URI base64) para el
banner de la tarjeta de usuario: el color de arriba debe coincidir con
alguna parte de la foto de perfil, como en Discord.

Estrategia: se dibuja la imagen en un canvas diminuto (muestreo rapido),
se agrupan los pixeles en buckets de color y se elige el bucket con mayor
peso ponderando la saturacion (así los fondos grises/transparentes no
le ganan al color caracteristico de la foto).

getDominantColor siempre resuelve: si no hay imagen, falla la carga o el
canvas, devuelve FALLBACK_BANNER_COLOR para que la tarjeta nunca quede rota.
*/

const FALLBACK_BANNER_COLOR = '#5865F2'

const SAMPLE_SIZE = 24
const MIN_ALPHA = 125

function rgbToHex(red, green, blue) {
  return (
    '#' +
    [red, green, blue]
      .map((value) => value.toString(16).padStart(2, '0'))
      .join('')
  )
}

/*
Peso de un pixel: la saturacion manda (0 a 1) pero con un piso para que
las zonas poco saturadas de la foto tambien cuenten un poco.
*/
function pixelWeight(red, green, blue) {
  const max = Math.max(red, green, blue)
  const min = Math.min(red, green, blue)

  const saturation = max === 0 ? 0 : (max - min) / max

  return 0.3 + saturation
}

function extractFromImage(image) {
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_SIZE
  canvas.height = SAMPLE_SIZE

  const context = canvas.getContext('2d')

  if (!context) {
    return null
  }

  context.drawImage(image, 0, 0, SAMPLE_SIZE, SAMPLE_SIZE)

  let pixels

  try {
    pixels = context.getImageData(0, 0, SAMPLE_SIZE, SAMPLE_SIZE).data
  }
  catch {
    return null
  }

  /* Buckets de 4 bits por canal (4096 combinaciones): el ganador define el color */
  const buckets = new Map()

  for (let index = 0; index < pixels.length; index += 4) {
    const alpha = pixels[index + 3]

    if (alpha < MIN_ALPHA) {
      continue
    }

    const red = pixels[index]
    const green = pixels[index + 1]
    const blue = pixels[index + 2]

    const key = `${red >> 4}-${green >> 4}-${blue >> 4}`
    const weight = pixelWeight(red, green, blue) * (alpha / 255)

    const bucket = buckets.get(key) ?? { weight: 0, red: 0, green: 0, blue: 0 }

    bucket.weight += weight
    bucket.red += red * weight
    bucket.green += green * weight
    bucket.blue += blue * weight

    buckets.set(key, bucket)
  }

  let best = null

  for (const bucket of buckets.values()) {
    if (!best || bucket.weight > best.weight) {
      best = bucket
    }
  }

  if (!best || best.weight === 0) {
    return null
  }

  return rgbToHex(
    Math.round(best.red / best.weight),
    Math.round(best.green / best.weight),
    Math.round(best.blue / best.weight)
  )
}

export function getDominantColor(image_src) {
  return new Promise((resolve) => {
    if (!image_src) {
      resolve(FALLBACK_BANNER_COLOR)
      return
    }

    const image = new Image()

    image.onload = () => {
      resolve(extractFromImage(image) ?? FALLBACK_BANNER_COLOR)
    }

    image.onerror = () => {
      resolve(FALLBACK_BANNER_COLOR)
    }

    image.src = image_src
  })
}

export { FALLBACK_BANNER_COLOR }
