import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { useApp } from '../store/useApp'
import { CATEGORIES, FAMILY_META, FAMILY_ORDER, FLOW_META } from '../domain/categories'
import type { MonthKey, PlannedItem } from '../domain/types'
import { Button } from './ui/primitives'
import { burst } from '../lib/wow'
import { newId } from '../lib/id'
import { useBoutonRetour } from '../lib/useBoutonRetour'
import { monthLabel } from '../lib/format'

/** Le report de fin de mois est écrit par la clôture : il ne se planifie pas. */
const PLANIFIABLES = CATEGORIES.filter((c) => c.id !== 'inc_carryover')

/** Planifier un élément sur un mois : intitulé, montant, catégorie, portée. */
export function PlanifierEcheance({ month, onClose }: { month: MonthKey; onClose: () => void }) {
  const addPlanned = useApp((s) => s.addPlanned)
  const pushToast = useApp((s) => s.pushToast)
  const [label, setLabel] = useState('')
  const [amount, setAmount] = useState(0)
  const [categoryId, setCategoryId] = useState('fix_other')
  const [recurrence, setRecurrence] = useState<PlannedItem['recurrence']>('monthly')

  // Le bouton retour du téléphone ferme la fenêtre, au lieu de quitter.
  useBoutonRetour(true, onClose)

  return (
    <motion.div
      className="fixed inset-0 z-50 grid place-items-center bg-[rgb(0_0_0/0.45)] p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="card w-full max-w-md p-6"
        initial={{ scale: 0.95, y: 12 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.96, opacity: 0 }}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Planifier un élément"
      >
        <h2 className="font-display text-2xl capitalize text-ink">{monthLabel(month)}</h2>
        <p className="mt-1 text-[0.85rem] text-ink-muted">
          Une charge fixe se répète chaque mois de l'année ; une dépense ponctuelle ne touche que ce
          mois. La saisie du mois proposera de tout préremplir.
        </p>

        <label className="mt-4 block">
          <span className="text-[0.85rem] font-semibold text-ink">Intitulé</span>
          <input
            autoFocus
            value={label}
            onChange={(event) => setLabel(event.target.value)}
            placeholder="Loyer, assurance, cadeau…"
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-2.5 text-[0.9rem] text-ink outline-none focus:border-brand"
          />
        </label>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <label className="block">
            <span className="text-[0.85rem] font-semibold text-ink">Montant</span>
            <span className="relative mt-1.5 block">
              <input
                type="number"
                min={1}
                value={amount || ''}
                onChange={(event) => setAmount(Math.max(0, Number(event.target.value)))}
                className="tabular w-full rounded-xl border border-line bg-surface px-4 py-2.5 pr-8 text-right text-[0.9rem] text-ink outline-none focus:border-brand"
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-[0.85rem] text-ink-muted">€</span>
            </span>
          </label>
          <label className="block">
            <span className="text-[0.85rem] font-semibold text-ink">Portée</span>
            <select
              value={recurrence}
              onChange={(event) => setRecurrence(event.target.value as PlannedItem['recurrence'])}
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[0.9rem] text-ink outline-none focus:border-brand"
            >
              <option value="monthly">Chaque mois</option>
              <option value="once">Ce mois uniquement</option>
            </select>
          </label>
        </div>

        <label className="mt-3 block">
          <span className="text-[0.85rem] font-semibold text-ink">Catégorie</span>
          <select
            value={categoryId}
            onChange={(event) => setCategoryId(event.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-[0.9rem] text-ink outline-none focus:border-brand"
          >
            {/*
              Les postes sont groupés par famille. Une liste de cent vingt
              entrées à plat ne se parcourt pas : on la fait défiler sans
              jamais retrouver ce qu'on cherche. Le navigateur affiche les
              groupes avec leur titre, et le défilement reprend un sens.
            */}
            {FAMILY_ORDER.map((famille) => {
              const postes = PLANIFIABLES.filter((c) => c.family === famille)
              if (postes.length === 0) return null
              return (
                <optgroup key={famille} label={FAMILY_META[famille].label}>
                  {postes.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.label} · {FLOW_META[category.flow].short}
                    </option>
                  ))}
                </optgroup>
              )
            })}
          </select>
        </label>

        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Annuler
          </Button>
          <Button
            icon="CalendarCheck"
            disabled={!label.trim() || amount <= 0}
            onClick={(event) => {
              burst(event.currentTarget as HTMLElement, ['indigo', 'amber'])
              addPlanned({
                id: newId('plan'),
                label: label.trim(),
                categoryId,
                amount: Math.round(amount),
                day: 1,
                recurrence,
                month: recurrence === 'once' ? month : undefined,
              })
              pushToast({
                title: 'Planifié !',
                detail:
                  recurrence === 'monthly'
                    ? `${label.trim()} · chaque mois`
                    : `${label.trim()} · ${monthLabel(month)}`,
                tone: 'indigo',
                icon: 'CalendarCheck',
              })
              onClose()
            }}
          >
            Planifier
          </Button>
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Enveloppe d'animation, pour que la fermeture ait lieu. */
export function PanneauEcheance({
  month,
  ouvert,
  onClose,
}: {
  month: MonthKey
  ouvert: boolean
  onClose: () => void
}) {
  return <AnimatePresence>{ouvert && <PlanifierEcheance month={month} onClose={onClose} />}</AnimatePresence>
}
