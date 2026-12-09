import clsx from 'clsx'
import { Icon } from './Icon'
import { TONE } from './ui/tone'
import { EMBLEME_BY_ID } from '../lib/emblemes'

/**
 * Photo de profil, emblème, ou initiale à défaut.
 *
 * Les trois se valent à l'affichage et occupent exactement la même place :
 * un profil neuf n'a pas de trou à l'endroit où l'on cherche son visage.
 */
export function Avatar({
  photo,
  avatar,
  displayName,
  size = 40,
  className,
}: {
  photo?: string
  avatar?: string
  displayName: string
  size?: number
  className?: string
}) {
  const embleme = avatar ? EMBLEME_BY_ID[avatar] : undefined

  /* La photo passe avant l'emblème : un visage dit mieux « c'est moi ». */
  if (photo) {
    return (
      <img
        src={photo}
        alt=""
        /* Le rayon par défaut cède la place à celui que l'appelant impose :
           la pastille de la barre est ronde, la vignette du profil est
           arrondie comme sa carte. */
        className={clsx('shrink-0 object-cover', className?.includes('rounded') ? undefined : 'rounded-full', className)}
        style={{ width: size, height: size }}
      />
    )
  }

  if (!embleme) {
    return (
      <span
        className={clsx('grid shrink-0 place-items-center rounded-full bg-brand font-bold text-on-accent', className)}
        style={{ width: size, height: size, fontSize: size * 0.4 }}
        aria-hidden
      >
        {(displayName.slice(0, 1) || '?').toUpperCase()}
      </span>
    )
  }

  return (
    <span
      className={clsx('grid shrink-0 place-items-center rounded-full', TONE[embleme.tone].bg, TONE[embleme.tone].deep, className)}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <Icon name={embleme.icon} size={size * 0.5} />
    </span>
  )
}
