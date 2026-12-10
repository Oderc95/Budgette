/**
 * Photo de profil : lecture d'un fichier, redimensionnement, encodage.
 *
 * La photo est stockée dans le navigateur, avec le reste du profil. Un
 * `localStorage` tient quelques méga-octets en tout : y verser les 4 Mo
 * d'une photo de téléphone ferait sauter l'enregistrement de tout le
 * budget. On réduit donc avant de stocker — côté le plus long à 256 px,
 * JPEG qualité 0,82 — ce qui pèse une vingtaine de kilo-octets et suffit
 * largement à une pastille de 56 px.
 */

/** Côté maximal de la photo stockée, en pixels. */
export const COTE_MAX = 256

/** Au-delà, on refuse de lire le fichier : ce n'est pas une photo de profil. */
export const POIDS_MAX = 8 * 1024 * 1024

export type Echec = 'type' | 'poids' | 'lecture'

/**
 * Réduit une image choisie par l'utilisateur en vignette carrée encodée.
 *
 * Le cadrage est centré : une photo portrait garde le visage, qui s'y
 * trouve presque toujours, plutôt que les pieds.
 */
export async function vignette(fichier: File): Promise<string> {
  if (!fichier.type.startsWith('image/')) throw new Error('type' satisfies Echec)
  if (fichier.size > POIDS_MAX) throw new Error('poids' satisfies Echec)

  const url = URL.createObjectURL(fichier)
  try {
    const image = await charger(url)
    const cote = Math.min(image.naturalWidth, image.naturalHeight)
    const canvas = document.createElement('canvas')
    canvas.width = COTE_MAX
    canvas.height = COTE_MAX
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('lecture' satisfies Echec)
    ctx.drawImage(
      image,
      (image.naturalWidth - cote) / 2,
      (image.naturalHeight - cote) / 2,
      cote,
      cote,
      0,
      0,
      COTE_MAX,
      COTE_MAX,
    )
    return canvas.toDataURL('image/jpeg', 0.82)
  } finally {
    URL.revokeObjectURL(url)
  }
}

function charger(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('lecture' satisfies Echec))
    image.src = url
  })
}
