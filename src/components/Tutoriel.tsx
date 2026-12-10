import { useEffect, useLayoutEffect, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useApp } from '../store/useApp'
import { LECONS } from '../domain/tutoriel'
import { Button } from './ui/primitives'
import { Icon } from './Icon'

/** Rectangle éclairé, en coordonnées d'écran. */
interface Trou {
  top: number
  left: number
  width: number
  height: number
}

const MARGE = 8

/**
 * La leçon elle-même : un voile sombre percé d'un trou, et une bulle.
 *
 * Le voile n'est pas un simple rectangle noir : le trou est obtenu par une
 * ombre portée démesurée autour de l'élément éclairé. C'est ce qui permet
 * de garder l'élément parfaitement net — un filtre ou un masque l'aurait
 * fait baver — et de laisser voir l'écran autour, assez pour se repérer.
 */
export function Tutoriel() {
  const leconEnCours = useApp((s) => s.leconEnCours)
  const fermerLecon = useApp((s) => s.fermerLecon)
  const lecon = leconEnCours ? LECONS[leconEnCours] : undefined
  const [trou, setTrou] = useState<Trou | null>(null)

  useLayoutEffect(() => {
    if (!lecon) return
    const cible = lecon.cible ? document.querySelector(lecon.cible) : null
    if (!cible) return
    /*
     * L'élément est d'abord amené à l'écran : une leçon qui désigne un
     * bouton situé deux écrans plus bas ne désigne rien du tout.
     */
    cible.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const mesurer = () => {
      const r = cible.getBoundingClientRect()
      setTrou({ top: r.top - MARGE, left: r.left - MARGE, width: r.width + MARGE * 2, height: r.height + MARGE * 2 })
    }
    const minuteur = setTimeout(mesurer, 320)
    window.addEventListener('resize', mesurer)
    return () => {
      clearTimeout(minuteur)
      window.removeEventListener('resize', mesurer)
      setTrou(null)
    }
  }, [lecon])

  // Pendant une leçon, l'écran ne défile pas : le trou resterait en arrière.
  useEffect(() => {
    if (!lecon) return
    const avant = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = avant
    }
  }, [lecon])

  if (!lecon) return null

  // La bulle se place sous le trou, ou au-dessus s'il n'y a pas la place.
  const dessous = !trou || trou.top + trou.height + 180 < window.innerHeight
  const haut = trou ? (dessous ? trou.top + trou.height + 12 : undefined) : undefined
  const bas = trou && !dessous ? window.innerHeight - trou.top + 12 : undefined

  return (
    <AnimatePresence>
      <motion.div
        key={lecon.id}
        className="fixed inset-0 z-[80]"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.22 }}
        role="dialog"
        aria-modal="true"
        aria-label={lecon.titre}
      >
        {/* Le voile. Sans cible, il couvre tout l'écran. */}
        {trou ? (
          <>
            <motion.div
              className="pointer-events-none absolute rounded-2xl"
              style={{
                top: trou.top,
                left: trou.left,
                width: trou.width,
                height: trou.height,
                boxShadow: '0 0 0 9999px rgb(10 6 8 / 0.72)',
                outline: '2px solid var(--c-brand)',
                outlineOffset: 2,
              }}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ type: 'spring', stiffness: 300, damping: 26 }}
            />
            {/* Le clic en dehors de la bulle ferme, comme partout ailleurs. */}
            <button
              type="button"
              aria-label="Fermer l’explication"
              onClick={fermerLecon}
              className="absolute inset-0 cursor-default"
            />
          </>
        ) : (
          <button
            type="button"
            aria-label="Fermer l’explication"
            onClick={fermerLecon}
            className="absolute inset-0 cursor-default bg-[rgb(10_6_8_/_0.72)]"
          />
        )}

        <motion.div
          className="pad-safe-x absolute left-0 right-0 [--pad-x:1rem]"
          style={
            trou
              ? { top: haut, bottom: bas }
              : { top: '50%', transform: 'translateY(-50%)' }
          }
          initial={{ opacity: 0, y: dessous ? 10 : -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1, type: 'spring', stiffness: 280, damping: 26 }}
        >
          <div className="mx-auto w-full max-w-sm rounded-2xl bg-surface p-4 shadow-xl">
            <p className="flex items-center gap-2 text-[0.72rem] font-bold uppercase tracking-wide text-brand-deep">
              <Icon name="Lightbulb" size={14} />
              Première fois
            </p>
            <h2 className="mt-1.5 font-display text-[1.1rem] leading-tight text-ink">{lecon.titre}</h2>
            <p className="mt-1.5 text-[0.86rem] leading-relaxed text-ink-soft">{lecon.corps}</p>
            {lecon.geste && (
              <p className="mt-2.5 flex items-center gap-2 rounded-xl bg-brand-soft px-3 py-2 text-[0.82rem] font-semibold text-brand-deep">
                <Icon name="ArrowRight" size={14} className="shrink-0" />
                {lecon.geste}
              </p>
            )}
            <Button full className="mt-3.5" onClick={fermerLecon}>
              J’ai compris
            </Button>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  )
}
