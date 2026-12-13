import { useState } from 'react'
import { AnimatePresence } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { EcartAnnuel } from '../components/EcartAnnuel'
import { PlanifierEcheance } from '../components/PlanifierEcheance'
import { RepartitionAnnuelle } from '../components/RepartitionAnnuelle'
import { CATEGORY_BY_ID, FLOW_META } from '../domain/categories'
import { summarize } from '../domain/budget'
import type { MonthKey } from '../domain/types'
import { Button, Card } from '../components/ui/primitives'
import { TONE } from '../components/ui/tone'
import { Icon } from '../components/Icon'
import { useCascade } from '../lib/useCascade'
import { euro, euroSigned, monthKey } from '../lib/format'

const MOIS_PLEINS = [
  'Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin',
  'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre',
]

/**
 * Mon année : le calendrier géant, un mois par case.
 *
 * La vue est mensuelle, jamais journalière : douze grandes cases qui montrent,
 * pour chaque mois, ce qui est prévu — les charges fixes répétées toute
 * l'année, les dépenses ponctuelles posées sur leur mois, les charges à venir
 * préparées à l'avance. On clique une case pour y planifier un élément ; la
 * saisie du mois (« Mon mois ») retrouve ensuite le détail de ce qui était
 * prévu, montants compris, et le pose d'un geste.
 */
export function Year() {
  const budgets = useApp((s) => s.budgets)
  const planned = useApp((s) => s.planned)
  const removePlanned = useApp((s) => s.removePlanned)

  const live = monthKey(new Date())
  const [annee, setAnnee] = useState(Number(live.slice(0, 4)))
  const [creating, setCreating] = useState<MonthKey | null>(null)
  /*
   * Douze cases dépliées font une page à défiler longuement pour trouver un
   * mois. On n'ouvre donc que celui du jour, et chaque case s'ouvre d'un
   * geste. Tout replié, la grille se resserre et redevient un calendrier
   * qu'on lit d'un coup d'œil.
   */
  const [deplies, setDeplies] = useState<string[]>([live])
  const basculer = (key: string) =>
    setDeplies((liste) => (liste.includes(key) ? liste.filter((k) => k !== key) : [...liste, key]))
  const grille = useCascade<HTMLDivElement>(':scope > *', [annee], { step: 25 })

  const parMois = Array.from({ length: 12 }, (_, index) => {
    const key = `${annee}-${String(index + 1).padStart(2, '0')}`
    const budget = budgets.find((b) => b.month === key)
    // Les récurrents d'abord — l'ossature du mois — puis les ponctuels.
    const items = planned
      .filter((item) => item.recurrence === 'monthly' || item.month === key)
      .sort((a, b) =>
        a.recurrence === b.recurrence
          ? a.label.localeCompare(b.label, 'fr')
          : a.recurrence === 'monthly'
            ? -1
            : 1,
      )
    return { key, index, budget, items, summary: summarize(budget, key) }
  })
  const suivis = parMois.filter((m) => m.budget && m.budget.lines.length > 0)
  const totalEpargne = suivis.reduce((sum, m) => sum + m.summary.totals.saving, 0)
  const resteMoyen =
    suivis.length > 0 ? suivis.reduce((sum, m) => sum + m.summary.livingAllowance, 0) / suivis.length : 0

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        {/*
          Le sélecteur d'année est le seul objet de cette ligne : collé à
          gauche sur un écran étroit, il semblait avoir perdu son voisin. Il
          se centre tant que la largeur ne donne rien d'autre à aligner.
        */}
        <div className="w-full min-w-0 text-center sm:w-auto sm:text-left">
          <p className="eyebrow">Mon année</p>
          <div className="mt-1 flex items-center justify-center gap-2 sm:justify-start">
            <button
              type="button"
              onClick={() => setAnnee(annee - 1)}
              className="grid size-8 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface-2"
              aria-label="Année précédente"
            >
              <Icon name="ChevronLeft" size={16} />
            </button>
            <h1 className="text-center font-display text-[1.55rem] leading-tight text-ink sm:text-[2rem]">
              Calendrier {annee}
            </h1>
            <button
              type="button"
              onClick={() => setAnnee(annee + 1)}
              className="grid size-8 place-items-center rounded-lg border border-line text-ink-soft transition hover:bg-surface-2"
              aria-label="Année suivante"
            >
              <Icon name="ChevronRight" size={16} />
            </button>
          </div>
          <p className="mx-auto mt-1.5 max-w-2xl text-[0.9rem] leading-relaxed text-ink-soft sm:mx-0">
            Cliquez un mois pour y planifier une charge fixe — répétée chaque mois —, une dépense
            ponctuelle ou une charge à venir. « Mon mois » proposera de tout préremplir.
          </p>
        </div>
      </header>

      {/* La répartition des revenus cumulés, puis l'écart aux prévisions :
          les deux lectures d'ensemble qu'on vient chercher ici, avant le
          détail mois par mois. */}
      <RepartitionAnnuelle annee={annee} />

      <EcartAnnuel annee={annee} />

      <Card>
        <div className="grid grid-cols-2 gap-3 px-5 py-4 sm:grid-cols-3">
          <div className="min-w-0">
            <p className="eyebrow">Total épargné</p>
            <p className="tabular mt-1 font-display text-lg text-amber-deep sm:text-xl">{euro(totalEpargne)}</p>
          </div>
          <div className="min-w-0">
            <p className="eyebrow">Reste à vivre moyen</p>
            <p className="tabular mt-1 font-display text-lg text-ink sm:text-xl">{euro(resteMoyen)} / mois</p>
          </div>
          <div className="min-w-0">
            <p className="eyebrow">Mois suivis</p>
            <p className="tabular mt-1 font-display text-lg text-ink sm:text-xl">{suivis.length} / 12</p>
          </div>
        </div>
      </Card>

      {/* Le calendrier géant : une case par mois, repliable */}
      <div className="flex items-center justify-between gap-3">
        <p className="text-[0.82rem] font-semibold text-ink-soft">
          {deplies.length === 0
            ? 'Les douze mois, repliés'
            : `${deplies.length} mois déplié${deplies.length > 1 ? 's' : ''}`}
        </p>
        <Button
          size="sm"
          variant="outline"
          icon={deplies.length === 0 ? 'ChevronDown' : 'Minus'}
          onClick={() => setDeplies(deplies.length === 0 ? parMois.map((m) => m.key) : [])}
        >
          {deplies.length === 0 ? 'Tout déplier' : 'Tout replier'}
        </Button>
      </div>

      <div
        ref={grille}
        className={clsx(
          'grid gap-3',
          deplies.length === 0
            ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-6'
            : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4',
        )}
      >
        {parMois.map((m) => {
          const courant = m.key === live
          const ouvert = deplies.includes(m.key)
          const suivi = !!m.budget && m.budget.lines.length > 0
          const totalPrevu = m.items.reduce((sum, item) => sum + item.amount, 0)
          return (
            <div
              key={m.key}
              className={clsx(
                'card group flex flex-col p-3.5 text-left transition',
                ouvert && 'min-h-[12rem]',
                courant && 'ring-2 ring-brand/35',
              )}
            >
              <header className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => basculer(m.key)}
                  aria-expanded={ouvert}
                  aria-label={`${ouvert ? 'Replier' : 'Déplier'} ${MOIS_PLEINS[m.index]} ${annee}`}
                  className="zone-appui relative -m-1 flex min-w-0 flex-1 items-center gap-2 rounded-lg p-1 text-left transition hover:bg-surface-2"
                >
                <Icon
                  name="ChevronDown"
                  size={14}
                  className={clsx('shrink-0 text-ink-muted transition-transform', !ouvert && '-rotate-90')}
                />
                <span
                  className={clsx(
                    'min-w-0 truncate font-display text-[1.05rem] leading-none',
                    courant ? 'text-brand-deep' : 'text-ink',
                  )}
                >
                  {MOIS_PLEINS[m.index]}
                </span>
                </button>
                {/*
                  Statut explicite, et trois seulement, ceux du cahier des
                  charges. « En cours » couvre le mois du jour et tout mois
                  déjà saisi mais pas encore arrêté : un mois rempli qu'on
                  annoncerait « à préparer » donnerait le sentiment d'avoir
                  perdu son travail.
                */}
                <button
                  type="button"
                  onClick={() => setCreating(m.key)}
                  aria-label={`Planifier un élément en ${MOIS_PLEINS[m.index]} ${annee}`}
                  title="Ajouter une charge, une dépense ou une échéance"
                  className="zone-appui relative ml-auto grid size-8 shrink-0 place-items-center rounded-lg border border-line text-ink-muted transition hover:border-brand hover:bg-brand-soft hover:text-brand-deep"
                >
                  <Icon name="Plus" size={15} />
                </button>
              </header>

              {/*
                Statut explicite, et trois seulement, ceux du cahier des
                charges. « En cours » couvre le mois du jour et tout mois
                déjà saisi mais pas encore arrêté : un mois rempli qu'on
                annoncerait « à préparer » donnerait le sentiment d'avoir
                perdu son travail.

                Il vit sous le nom du mois et non à côté : à deux colonnes,
                une pastille posée dans l'en-tête chevauchait le « + ».
                Replié, il partage sa ligne avec le prévu.
              */}
              <div className="mt-2 flex items-center gap-2">
                {m.budget?.closed ? (
                  <span className="chip shrink-0 bg-mint-soft px-1.5 py-0 text-[0.62rem] text-mint-deep">
                    <Icon name="Check" size={10} />
                    Clôturé
                  </span>
                ) : courant || suivi ? (
                  <span className="chip shrink-0 bg-brand-soft px-1.5 py-0 text-[0.62rem] text-brand-deep">
                    En cours
                  </span>
                ) : (
                  <span className="chip shrink-0 bg-surface-2 px-1.5 py-0 text-[0.62rem] text-ink-muted">
                    À préparer
                  </span>
                )}
              </div>

              {!ouvert && (
                <p className="tabular mt-1.5 text-[0.78rem] text-ink-muted">
                  {totalPrevu > 0 ? (
                    <>
                      Prévu <span className="font-semibold text-ink">{euro(totalPrevu)}</span>
                    </>
                  ) : (
                    'Mois libre'
                  )}
                </p>
              )}

              {ouvert && (
                <>
              <ul className="mt-2.5 flex flex-1 flex-col gap-1">
                {m.items.map((item) => {
                  const tone = TONE[FLOW_META[CATEGORY_BY_ID[item.categoryId]?.flow ?? 'charge'].tone]
                  return (
                    <li key={item.id} className={clsx('flex items-center gap-1.5 rounded-lg px-2 py-1', tone.bg)}>
                      {item.recurrence === 'monthly' && (
                        <Icon name="Repeat" size={10} className={clsx('shrink-0', tone.deep)} aria-label="Chaque mois" />
                      )}
                      <span className={clsx('min-w-0 flex-1 text-[0.72rem] font-medium leading-snug', tone.deep)}>
                        {item.label}
                      </span>
                      <span className={clsx('tabular shrink-0 text-[0.72rem] font-semibold', tone.deep)}>
                        {euro(item.amount)}
                      </span>
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation()
                          removePlanned(item.id)
                        }}
                        aria-label={`Supprimer ${item.label}`}
                        title={item.recurrence === 'monthly' ? 'Supprimer — tous les mois' : 'Supprimer'}
                        className="zone-appui grid size-5 shrink-0 place-items-center rounded text-ink-muted transition hover:text-berry-deep"
                      >
                        <Icon name="X" size={11} />
                      </button>
                    </li>
                  )
                })}
                {m.items.length === 0 && (
                  <li className="rounded-lg border border-dashed border-line px-2 py-1.5 text-[0.7rem] text-ink-muted">
                    Rien de prévu — le « + » pose une échéance
                  </li>
                )}
              </ul>

              <footer className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 border-t border-line pt-2 text-[0.68rem] text-ink-muted">
                {totalPrevu > 0 && (
                  <span>
                    Prévu <span className="tabular font-semibold text-ink">{euro(totalPrevu)}</span>
                  </span>
                )}
                {suivi && (
                  <>
                    <span>
                      Épargne{' '}
                      <span className="tabular font-semibold text-amber-deep">{euro(m.summary.totals.saving)}</span>
                    </span>
                    <span>
                      Fin{' '}
                      <span
                        className={clsx(
                          'tabular font-semibold',
                          m.summary.endOfMonth >= 0 ? 'text-mint-deep' : 'text-berry-deep',
                        )}
                      >
                        {euroSigned(m.summary.endOfMonth)}
                      </span>
                    </span>
                  </>
                )}
                {totalPrevu === 0 && !suivi && <span>Mois libre</span>}
              </footer>
                </>
              )}
            </div>
          )
        })}
      </div>

      <AnimatePresence>
        {creating !== null && <PlanifierEcheance month={creating} onClose={() => setCreating(null)} />}
      </AnimatePresence>
    </div>
  )
}
