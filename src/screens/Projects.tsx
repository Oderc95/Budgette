import { useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { useLecon } from '../lib/useLecon'
import { Button, Card, Chip } from '../components/ui/primitives'
import { TONE } from '../components/ui/tone'
import { Icon } from '../components/Icon'
import { Mascot } from '../components/Mascot'
import { movementsBalance, pocketBalance } from '../domain/budget'
import type { SavingsPocket, Tone as Teinte } from '../domain/types'
import { newId } from '../lib/id'
import { burst } from '../lib/wow'
import { euro, monthLabel } from '../lib/format'

/**
 * Projets — la destination de l'épargne.
 *
 * Le cahier des charges insiste sur un point : cet écran doit rendre la
 * progression visible « sans confondre les sommes épargnées avec les dépenses
 * courantes ». Rien de ce qui s'affiche ici n'est une dépense : ce sont des
 * sommes qui existent toujours, simplement affectées.
 *
 * Trois actions, pas une de plus : créer un projet, y ajouter une somme, en
 * retirer une. Le détail retrace les deux dernières — une épargne dont on ne
 * voit pas les retraits est une épargne qu'on cesse de croire.
 *
 * « Enregistrer une utilisation » était le libellé d'origine : exact, et
 * incompréhensible. « Retirer une somme » dit le geste, et fait pendant à
 * « Ajouter une somme » — deux boutons qui se répondent se comprennent sans
 * qu'on les explique.
 */

/** Modèles de projet proposés à la création, pour éviter la page blanche. */
const MODELES: { label: string; icon: string; tone: Teinte; target: number }[] = [
  { label: 'Vacances', icon: 'Plane', tone: 'orchid', target: 1500 },
  { label: 'Voiture', icon: 'Car', tone: 'indigo', target: 6000 },
  { label: 'Apport logement', icon: 'HousePlus', tone: 'indigo', target: 15000 },
  { label: 'Équipement', icon: 'Monitor', tone: 'berry', target: 900 },
  { label: 'Travaux', icon: 'Hammer', tone: 'amber', target: 3000 },
  { label: 'Autre projet', icon: 'Target', tone: 'mint', target: 1000 },
]

export function Projects() {
  const pockets = useApp((s) => s.pockets)
  const budgets = useApp((s) => s.budgets)
  const addPocket = useApp((s) => s.addPocket)
  const moveOnProject = useApp((s) => s.moveOnProject)
  const removeProject = useApp((s) => s.removeProject)
  const updateProject = useApp((s) => s.updateProject)

  // Rien à expliquer tant qu'il n'y a pas de caisse à alimenter.
  useLecon('projet', pockets.length > 0)

  /** Projet dont le détail est déplié. */
  const [ouvert, setOuvert] = useState<string | null>(null)
  /** Projet et sens du mouvement en cours de saisie. */
  const [mouvement, setMouvement] = useState<{ id: string; kind: 'ajout' | 'utilisation' } | null>(null)
  const [montant, setMontant] = useState('')
  const [note, setNote] = useState('')
  const [creation, setCreation] = useState(false)
  /** Projet dont le panneau de réglage est ouvert. */
  const [reglage, setReglage] = useState<string | null>(null)

  // La réserve de sécurité d'abord : c'est l'ordre du cahier des charges, et
  // c'est aussi l'ordre dans lequel on doit remplir ses poches.
  const liste = [...pockets].sort(
    (a, b) =>
      // Les projets rangés passent derrière ceux en cours, quelle que soit
      // leur priorité : un projet financé n'a plus besoin d'attention.
      Number(Boolean(a.archived)) - Number(Boolean(b.archived)) ||
      Number(Boolean(b.priority)) - Number(Boolean(a.priority)),
  )
  const total = liste.reduce((somme, p) => somme + pocketBalance(p, budgets), 0)

  function enregistrer() {
    if (!mouvement) return
    const valeur = Math.max(0, Number(montant))
    if (valeur <= 0) return
    moveOnProject(mouvement.id, { amount: valeur, kind: mouvement.kind, note: note.trim() || undefined })
    setMouvement(null)
    setMontant('')
    setNote('')
  }

  function creer(modele: (typeof MODELES)[number]) {
    const projet: SavingsPocket = {
      id: newId('pocket'),
      label: modele.label,
      icon: modele.icon,
      tone: modele.tone,
      target: modele.target,
      openingBalance: 0,
      movements: [],
    }
    addPocket(projet)
    setCreation(false)
    // Le projet s'ouvre sur son réglage : un modèle n'est qu'un point de
    // départ, et le nom comme l'objectif se renseignent dans la foulée.
    setOuvert(projet.id)
    setReglage(projet.id)
  }

  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Projets</p>
          <h1 className="mt-1 font-display text-[2rem] leading-tight text-ink">Épargnez à votre rythme.</h1>
        </div>
        <Button icon="Plus" onClick={() => setCreation(true)}>
          Créer un projet
        </Button>
      </header>

      {/* Total constitué */}
      <Card>
        <div className="flex items-center gap-4 px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="eyebrow">Total constitué</p>
            <p className="tabular mt-1 font-display text-[2.1rem] leading-none text-brand-deep">{euro(total)}</p>
            <p className="mt-1 text-[0.8rem] text-ink-muted">
              Sommes affectées à vos réserves et projets. Elles ne sont pas dépensées.
            </p>
          </div>
          <Mascot stageIndex={Math.min(11, Math.floor(liste.length * 2 + 2))} size={72} />
        </div>
      </Card>

      {/* Création : des modèles plutôt qu'un formulaire vide. */}
      <AnimatePresence>
        {creation && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card>
              <div className="px-5 py-4">
                <p className="font-display text-[1.05rem] text-ink">Pour quoi mettez-vous de côté ?</p>
                <p className="mt-0.5 text-[0.8rem] leading-snug text-ink-muted">
                  Choisissez un point de départ. Le nom, l’objectif et la date se règlent juste après —
                  rien n’est figé.
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {MODELES.map((modele) => (
                    <button
                      key={modele.label}
                      type="button"
                      onClick={() => creer(modele)}
                      className="flex items-center gap-2 rounded-xl border border-line bg-surface p-3 text-left transition hover:border-brand hover:bg-brand-soft"
                    >
                      <span className={clsx('grid size-8 shrink-0 place-items-center rounded-lg', TONE[modele.tone].bg, TONE[modele.tone].deep)}>
                        <Icon name={modele.icon} size={15} />
                      </span>
                      <span className="min-w-0">
                        <span className="block text-[0.84rem] font-semibold leading-snug text-ink">
                          {modele.label}
                        </span>
                        <span className="tabular block text-[0.7rem] leading-snug text-ink-muted">
                          à partir de {euro(modele.target)}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
                <Button variant="ghost" full className="mt-3" onClick={() => setCreation(false)}>
                  Annuler
                </Button>
              </div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex flex-col gap-3">
        <p className="eyebrow">Mes réserves et projets</p>

        {liste.map((projet) => {
          const solde = pocketBalance(projet, budgets)
          const cible = projet.target
          const part = cible ? Math.min(1, solde / cible) : 0
          const reste = cible ? Math.max(0, cible - solde) : 0
          const tone = TONE[projet.tone]
          const detailOuvert = ouvert === projet.id
          const mouvements = [...(projet.movements ?? [])].reverse()

          return (
            <Card key={projet.id}>
              <div className="px-5 py-4">
                <div className="flex items-start gap-3">
                  <span className={clsx('grid size-10 shrink-0 place-items-center rounded-xl', tone.bg, tone.deep)}>
                    <Icon name={projet.icon} size={19} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-[1.05rem] leading-tight text-ink">{projet.label}</span>
                      {projet.archived && (
                        <Chip tone="mint" icon="BookCheck">
                          Financé
                        </Chip>
                      )}
                      {projet.priority && !projet.archived && (
                        <Chip tone="berry" icon="Shield">
                          Prioritaire
                        </Chip>
                      )}
                    </p>
                    <p className="tabular mt-0.5 text-[0.82rem] text-ink-soft">
                      <span className={clsx('font-semibold', tone.deep)}>{euro(solde)}</span> constitués
                      {cible !== null && <> · objectif {euro(cible)}</>}
                    </p>
                  </div>
                  {cible !== null && (
                    <span className="tabular shrink-0 text-[0.82rem] font-semibold text-ink-muted">
                      {Math.round(part * 100)} %
                    </span>
                  )}
                </div>

                {cible !== null && (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-surface-2">
                    <motion.span
                      className={clsx('block h-full rounded-full', tone.solid)}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${part * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                  <span className="tabular text-[0.8rem] text-ink-soft">
                    {cible !== null ? (
                      <>
                        Reste à réunir <span className="font-semibold text-ink">{euro(reste)}</span>
                      </>
                    ) : (
                      'Sans plafond'
                    )}
                  </span>
                  <span className="flex items-center gap-1.5 text-[0.76rem] text-ink-muted">
                    <Icon name="CalendarDays" size={13} />
                    {projet.deadline ? `Date cible : ${monthLabel(projet.deadline)}` : 'Sans date cible'}
                  </span>
                </div>

                {/*
                  Trois actions, trois colonnes, un seul encadré. Empilées en
                  pleine largeur, elles occupaient la moitié de la carte pour
                  trois gestes dont deux sont rares.
                */}
                <div className="mt-3 grid grid-cols-3 gap-1 rounded-2xl border border-line bg-surface-2 p-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        burst(event.currentTarget, [projet.tone, 'mint'])
                        setMouvement({ id: projet.id, kind: 'ajout' })
                        setMontant('')
                        setNote('')
                      }}
                      data-lecon="projet"
                      className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[0.72rem] font-semibold text-brand-deep transition hover:bg-brand-soft"
                    >
                      <Icon name="Plus" size={16} />
                      Ajouter
                    </button>
                    <button
                      type="button"
                      disabled={solde <= 0}
                      onClick={() => {
                        setMouvement({ id: projet.id, kind: 'utilisation' })
                        setMontant('')
                        setNote('')
                      }}
                      className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[0.72rem] font-semibold text-ink-soft transition hover:bg-surface disabled:opacity-40"
                    >
                      <Icon name="ArrowDownFromLine" size={16} />
                      Retirer
                    </button>
                    <button
                      type="button"
                      onClick={() => setReglage(reglage === projet.id ? null : projet.id)}
                      aria-expanded={reglage === projet.id}
                      className="flex flex-col items-center gap-1 rounded-xl px-1 py-2 text-[0.72rem] font-semibold text-ink-soft transition hover:bg-surface"
                    >
                      <Icon name="PenLine" size={16} />
                      Modifier
                    </button>
                </div>

                <div className="mt-2 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="ghost"
                    iconRight={detailOuvert ? 'ChevronDown' : 'ChevronRight'}
                    onClick={() => setOuvert(detailOuvert ? null : projet.id)}
                  >
                    Voir le projet
                  </Button>
                  {/*
                    L'archivage n'apparaît qu'une fois l'objectif atteint :
                    proposer de ranger un projet à moitié financé n'aurait
                    aucun sens. Rien n'est perdu — le solde et l'historique
                    restent, et le projet se rouvre.
                  */}
                  {projet.archived ? (
                    <Button
                      size="sm"
                      variant="outline"
                      icon="RotateCcw"
                      className="ml-auto"
                      onClick={() => updateProject(projet.id, { archived: false })}
                    >
                      Rouvrir
                    </Button>
                  ) : (
                    cible !== null && (
                      <Button
                        size="sm"
                        variant="outline"
                        icon="BookCheck"
                        className="ml-auto"
                        onClick={(event) => {
                          burst(event.currentTarget, [projet.tone, 'mint'])
                          /*
                            Marquer financé, c'est verser ce qui manque : le
                            projet ne peut pas être « financé » et afficher
                            en même temps un reste à réunir. Si le solde y
                            est déjà, on range, sans mouvement fictif.
                          */
                          if (reste > 0) {
                            moveOnProject(projet.id, {
                              amount: reste,
                              kind: 'ajout',
                              note: 'Complément de financement',
                            })
                          }
                          updateProject(projet.id, { archived: true })
                        }}
                      >
                        {reste > 0 ? 'Financer' : 'Archiver'}
                      </Button>
                    )
                  )}
                </div>

                {/*
                  Réglage du projet. Un modèle donne un nom et un montant de
                  départ, pas une décision : les deux se corrigent ici, ainsi
                  que la date cible, qui reste facultative.
                */}
                <AnimatePresence>
                  {reglage === projet.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 flex flex-col gap-2.5 rounded-2xl border border-line bg-surface-2 p-3.5">
                        <label className="flex flex-col gap-1">
                          <span className="text-[0.76rem] font-semibold text-ink-soft">Nom du projet</span>
                          <input
                            value={projet.label}
                            onChange={(event) => updateProject(projet.id, { label: event.target.value })}
                            placeholder="Vacances en Italie"
                            className="rounded-xl border border-line bg-surface px-3 py-2.5 text-ink outline-none focus:border-brand"
                          />
                        </label>

                        <div className="flex flex-wrap gap-2.5">
                          <label className="flex min-w-0 flex-1 basis-[8rem] flex-col gap-1">
                            <span className="text-[0.76rem] font-semibold text-ink-soft">Objectif</span>
                            <span className="relative">
                              <input
                                type="number"
                                inputMode="decimal"
                                min={0}
                                step={50}
                                value={projet.target ?? ''}
                                placeholder="Sans plafond"
                                onChange={(event) =>
                                  updateProject(projet.id, {
                                    // Un champ vidé veut dire « sans plafond »,
                                    // pas « objectif de zéro euro ».
                                    target: event.target.value === '' ? null : Math.max(0, Number(event.target.value)),
                                  })
                                }
                                className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2.5 pr-7 text-right text-ink outline-none focus:border-brand"
                              />
                              <span className="pointer-events-none absolute inset-y-0 right-2.5 grid place-items-center text-ink-muted">
                                €
                              </span>
                            </span>
                          </label>

                          <label className="flex min-w-0 flex-1 basis-[8rem] flex-col gap-1">
                            <span className="text-[0.76rem] font-semibold text-ink-soft">
                              Date cible <span className="font-normal text-ink-muted">· facultative</span>
                            </span>
                            <input
                              type="month"
                              value={projet.deadline ?? ''}
                              onChange={(event) =>
                                updateProject(projet.id, { deadline: event.target.value || undefined })
                              }
                              className="w-full min-w-0 rounded-xl border border-line bg-surface px-3 py-2.5 text-ink outline-none focus:border-brand"
                            />
                          </label>
                        </div>

                        <div>
                          <span className="text-[0.76rem] font-semibold text-ink-soft">Emblème</span>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            {MODELES.map((modele) => (
                              <button
                                key={modele.icon + modele.tone}
                                type="button"
                                onClick={() => updateProject(projet.id, { icon: modele.icon, tone: modele.tone })}
                                aria-label={`Emblème ${modele.label}`}
                                aria-pressed={projet.icon === modele.icon}
                                className={clsx(
                                  'grid size-9 place-items-center rounded-xl border-2 transition',
                                  projet.icon === modele.icon ? 'border-brand' : 'border-transparent',
                                  TONE[modele.tone].bg,
                                  TONE[modele.tone].deep,
                                )}
                              >
                                <Icon name={modele.icon} size={16} />
                              </button>
                            ))}
                          </div>
                        </div>

                        <Button size="sm" variant="outline" full onClick={() => setReglage(null)}>
                          Terminé
                        </Button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Saisie du mouvement, juste sous le projet concerné. */}
                <AnimatePresence>
                  {mouvement?.id === projet.id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 rounded-2xl border border-line bg-surface-2 p-3.5">
                        <p className="text-[0.85rem] font-semibold text-ink">
                          {mouvement.kind === 'ajout'
                            ? `Ajouter une somme à « ${projet.label} »`
                            : `Retirer une somme de « ${projet.label} »`}
                        </p>
                        <div className="mt-2.5 flex flex-wrap gap-2">
                          <label className="relative min-w-[8rem] flex-1">
                            <input
                              autoFocus
                              type="number"
                              inputMode="decimal"
                              min={0}
                              max={mouvement.kind === 'utilisation' ? solde : undefined}
                              value={montant}
                              onChange={(event) => setMontant(event.target.value)}
                              placeholder="0"
                              aria-label="Montant"
                              className="tabular w-full rounded-xl border border-line bg-surface px-3 py-2.5 pr-8 text-right text-ink outline-none focus:border-brand"
                            />
                            <span className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-ink-muted">
                              €
                            </span>
                          </label>
                          <input
                            value={note}
                            onChange={(event) => setNote(event.target.value)}
                            placeholder="Motif (facultatif)"
                            aria-label="Motif"
                            className="min-w-[9rem] flex-[2] rounded-xl border border-line bg-surface px-3 py-2.5 text-ink outline-none focus:border-brand"
                          />
                        </div>
                        <div className="mt-2.5 flex gap-2">
                          <Button size="sm" onClick={enregistrer} disabled={Number(montant) <= 0}>
                            Enregistrer
                          </Button>
                          <Button size="sm" variant="ghost" onClick={() => setMouvement(null)}>
                            Annuler
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Détail : ce qui est entré, ce qui est sorti. */}
                <AnimatePresence>
                  {detailOuvert && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="mt-3 border-t border-line pt-3">
                        <p className="eyebrow mb-2">Versements et retraits</p>
                        {mouvements.length === 0 ? (
                          <p className="text-[0.8rem] leading-snug text-ink-muted">
                            Aucun versement ni retrait depuis cet écran. Ce projet est alimenté par la ligne
                            d’épargne de « Mon mois ».
                          </p>
                        ) : (
                          <ul className="flex flex-col gap-1.5">
                            {mouvements.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-center gap-2.5 rounded-xl border border-line bg-surface-2 px-3 py-2"
                              >
                                <span
                                  className={clsx(
                                    'grid size-7 shrink-0 place-items-center rounded-lg',
                                    m.kind === 'ajout' ? 'bg-mint-soft text-mint-deep' : 'bg-amber-soft text-amber-deep',
                                  )}
                                >
                                  <Icon name={m.kind === 'ajout' ? 'Plus' : 'ArrowDownFromLine'} size={13} />
                                </span>
                                <span className="min-w-0 flex-1">
                                  <span className="block text-[0.84rem] font-medium leading-snug text-ink">
                                    {m.note ?? (m.kind === 'ajout' ? 'Versement' : 'Retrait')}
                                  </span>
                                  <span className="block text-[0.7rem] text-ink-muted">
                                    {new Date(m.date).toLocaleDateString('fr-FR', {
                                      day: 'numeric',
                                      month: 'long',
                                      year: 'numeric',
                                    })}
                                  </span>
                                </span>
                                <span
                                  className={clsx(
                                    'tabular shrink-0 text-[0.85rem] font-semibold',
                                    m.kind === 'ajout' ? 'text-mint-deep' : 'text-amber-deep',
                                  )}
                                >
                                  {m.kind === 'ajout' ? '+' : '−'}
                                  {euro(m.amount)}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}

                        {(projet.movements?.length ?? 0) > 0 && (
                          <p className="tabular mt-2 text-[0.76rem] text-ink-muted">
                            Versements moins retraits : {euro(movementsBalance(projet))} · le reste vient des
                            lignes d’épargne de vos mois.
                          </p>
                        )}

                        {!projet.priority && (
                          <Button
                            size="sm"
                            variant="ghost"
                            icon="X"
                            className="mt-2"
                            onClick={() => removeProject(projet.id)}
                          >
                            Supprimer ce projet
                          </Button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </Card>
          )
        })}
      </div>

      <p className="flex items-center justify-center gap-2 text-[0.8rem] text-ink-muted">
        <Icon name="Sprout" size={14} className="text-mint" />
        Chaque versement fait avancer vos projets.
      </p>
    </div>
  )
}
