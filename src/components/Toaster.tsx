import { useEffect } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { Icon } from './Icon'
import { TONE } from './ui/tone'

/** Durée d'affichage, en phase avec la jauge dessinée au bas de la bulle. */
const DUREE = 4600

/**
 * Une bulle : elle s'efface seule, au clic, ou d'un glissement latéral.
 *
 * Le minuteur est ici, dans le composant qui l'affiche, et non seulement
 * dans le magasin : une bulle écrite directement dans la liste restait
 * sinon à l'écran indéfiniment, et il fallait la toucher pour s'en
 * débarrasser. Deux secondes de marge sur la jauge laissent au minuteur du
 * magasin la main quand il existe, et rattrapent le cas contraire.
 */
function Bulle({
  toastId,
  onDismiss,
  children,
  ...rest
}: ComponentProps<typeof motion.button> & {
  toastId: number
  onDismiss: (id: number) => void
  children: ReactNode
}) {
  useEffect(() => {
    const minuteur = window.setTimeout(() => onDismiss(toastId), DUREE + 2000)
    return () => window.clearTimeout(minuteur)
  }, [toastId, onDismiss])

  return (
    <motion.button
      type="button"
      onClick={() => onDismiss(toastId)}
      drag="x"
      dragConstraints={{ left: 0, right: 0 }}
      dragElastic={0.7}
      dragMomentum={false}
      onDragEnd={(_, info) => {
        // Un geste franc, ou un geste court mais rapide : les deux comptent.
        if (Math.abs(info.offset.x) > 80 || Math.abs(info.velocity.x) > 520) onDismiss(toastId)
      }}
      {...rest}
    >
      {children}
    </motion.button>
  )
}

/**
 * Notifications de récompense.
 *
 * Elles sont traitées comme un gain de jeu, pas comme un message système :
 * pastille pleine, valeur mise en avant, jauge de disparition, et une entrée
 * élastique depuis le bas. Trois au maximum sont visibles à la fois.
 */
export function Toaster() {
  const toasts = useApp((s) => s.toasts)
  const dismiss = useApp((s) => s.dismissToast)

  return (
    <div
      className="above-tabbar pointer-events-none fixed inset-x-0 z-50 flex flex-col items-center gap-2.5 px-4 lg:bottom-6 lg:left-auto lg:right-6 lg:items-end"
      role="status"
      aria-live="polite"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast, index) => {
          const tone = TONE[toast.tone]
          return (
            <Bulle
              key={toast.id}
              toastId={toast.id}
              onDismiss={dismiss}
              layout
              className={clsx(
                'pointer-events-auto relative flex w-full max-w-sm items-center gap-3 overflow-hidden rounded-2xl',
                'border border-line bg-surface py-3 pl-3 pr-4 text-left shadow-lift',
              )}
              initial={{ opacity: 0, y: 28, scale: 0.88, rotate: -1.5 }}
              animate={{ opacity: 1, y: 0, scale: 1, rotate: 0 }}
              exit={{ opacity: 0, x: 24, scale: 0.9, transition: { duration: 0.2 } }}
              transition={{ type: 'spring', stiffness: 380, damping: 22, delay: index * 0.04 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
            >
              {/* Aplat teinté très léger, pour colorer la notification sans nuire à la lisibilité */}
              <span className={clsx('absolute inset-0 opacity-60', tone.bg)} aria-hidden />
              <span className={clsx('absolute inset-y-0 left-0 w-1', tone.solid)} aria-hidden />

              <motion.span
                className={clsx(
                  'relative grid size-11 shrink-0 place-items-center rounded-xl text-on-accent',
                  tone.solid,
                )}
                initial={{ scale: 0.4, rotate: -25 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 420, damping: 12, delay: 0.08 }}
              >
                <Icon name={toast.icon ?? 'Sparkles'} size={20} />
              </motion.span>

              <span className="relative min-w-0 flex-1">
                <span className={clsx('block font-display text-[1.05rem] leading-tight', tone.deep)}>
                  {toast.title}
                </span>
                {toast.detail && (
                  <span className="mt-0.5 block text-[0.8rem] leading-snug text-ink-soft">{toast.detail}</span>
                )}
              </span>

              {/* Jauge de disparition : la notification s'efface au bout du compte */}
              <motion.span
                className={clsx('absolute bottom-0 left-0 h-[3px] rounded-full', tone.solid)}
                initial={{ width: '100%' }}
                animate={{ width: '0%' }}
                transition={{ duration: DUREE / 1000, ease: 'linear' }}
                aria-hidden
              />
            </Bulle>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
