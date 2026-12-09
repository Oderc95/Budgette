import clsx from 'clsx'
import { Icon } from './Icon'
import { TONE } from './ui/tone'
import { EMBLEME_BY_ID } from '../lib/emblemes'

/**
 * Emblème de profil, ou initiale à défaut.
 *
 * Sans emblème choisi, l'initiale du prénom tient sa place : un profil neuf
 * n'a pas de trou à l'endroit où l'on cherche son visage.
 */
export function Avatar({
  avatar,
  displayName,
  size = 40,
  className,
}: {
  avatar?: string
  displayName: string
  size?: number
  className?: string
}) {
  const embleme = avatar ? EMBLEME_BY_ID[avatar] : undefined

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
