import { useMemo, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { CATEGORIES, CATEGORY_BY_ID, FAMILY_META } from '../domain/categories'
import { chargesAmorce, revenusAmorce } from '../domain/amorce'
import { euro } from '../lib/format'
import { Ambient, Button } from '../components/ui/primitives'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'

/**
 * Première saisie, juste après le questionnaire.
 *
 * Le questionnaire a dit *quelles* sortes de revenus et de charges existent.
 * Il n'a pas dit combien elles pèsent — et sans montants, « Mon mois »
 * s'ouvre vide : rien à pointer, rien à comparer, aucun reste à vivre. Cette
 * étape est donc obligatoire, mais au sens le plus étroit possible : un
 * revenu et une charge suffisent à passer. Le reste peut attendre.
 *
 * Chaque montant déclaré ici devient trois choses d'un coup : la ligne du
 * mois en cours, son prévisionnel, et une échéance mensuelle — de sorte que
 * les mois suivants s'ouvrent déjà remplis. Et rien n'est figé : la dernière
 * phrase de l'écran le dit, tout se modifie ensuite dans « Mon mois ».
 */

type Brouillon = { categoryId: string; montant: string }

const ETAPES = [
  {
    cle: 'revenus' as const,
    titre: 'Ce qui rentre chaque mois',
    sous: 'Les sommes qui tombent régulièrement. Un ordre de grandeur suffit.',
    icone: 'TrendingUp',
  },
  {
    cle: 'charges' as const,
    titre: 'Ce qui part chaque mois',
    sous: 'Les prélèvements que vous ne décidez plus : loyer, énergie, abonnements.',
    icone: 'Repeat',
  },
]

/** Une ligne de saisie : libellé du poste à gauche, montant à droite. */
function Ligne({
  categoryId,
  montant,
  onMontant,
  onRetirer,
}: {
  categoryId: string
  montant: string
  onMontant: (valeur: string) => void
  onRetirer: () => void
}) {
  const categorie = CATEGORY_BY_ID[categoryId]
  if (!categorie) return null
  const rempli = Number(montant) > 0

  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      className="grid grid-cols-[2.25rem_minmax(0,1fr)_7rem_1.75rem] items-center gap-2"
    >
      <span
        className={clsx(
          'grid h-9 w-9 place-items-center rounded-xl',
          rempli ? 'bg-brand-soft text-brand-deep' : 'bg-surface-2 text-ink-muted',
        )}
      >
        <Icon name={categorie.icon} size={16} />
      </span>

      <span className="min-w-0">
        <span className="block truncate text-[0.9rem] font-semibold text-ink">{categorie.label}</span>
        <span className="block truncate text-[0.7rem] text-ink-muted">
          {FAMILY_META[categorie.family].label}
        </span>
      </span>

      <span className="relative">
        <input
          type="number"
          inputMode="decimal"
          min={0}
          step={1}
          value={montant}
          placeholder="0"
          aria-label={`Montant mensuel pour ${categorie.label}`}
          onChange={(event) => onMontant(event.target.value)}
          className={clsx(
            'tabular w-full rounded-xl border bg-surface py-2 pl-2 pr-6 text-right text-[0.9rem] text-ink outline-none transition',
            rempli ? 'border-line-strong' : 'border-line',
            'focus:border-brand',
          )}
        />
        <span className="pointer-events-none absolute inset-y-0 right-2 grid place-items-center text-[0.8rem] text-ink-muted">
          €
        </span>
      </span>

      <button
        type="button"
        onClick={onRetirer}
        aria-label={`Retirer ${categorie.label}`}
        className="zone-appui relative grid h-7 w-7 place-items-center rounded-lg text-ink-muted transition hover:bg-surface-2 hover:text-ink"
      >
        <Icon name="Minus" size={14} />
      </button>
    </motion.li>
  )
}

/** Sélecteur replié : « Une autre ligne » ouvre le catalogue du flux. */
function Ajout({ flux, exclus, onChoix }: { flux: 'income' | 'charge'; exclus: string[]; onChoix: (id: string) => void }) {
  const [ouvert, setOuvert] = useState(false)
  const choix = useMemo(
    () =>
      CATEGORIES.filter(
        (categorie) =>
          categorie.flow === flux && categorie.id !== 'inc_carryover' && !exclus.includes(categorie.id),
      ),
    [flux, exclus],
  )

  if (choix.length === 0) return null

  return (
    <div className="pt-1">
      {!ouvert ? (
        <Button variant="ghost" size="sm" icon="Plus" onClick={() => setOuvert(true)}>
          Une autre ligne
        </Button>
      ) : (
        <div className="rounded-2xl border border-line bg-surface-2 p-2">
          <div className="max-h-52 overflow-y-auto">
            {choix.map((categorie) => (
              <button
                key={categorie.id}
                type="button"
                onClick={() => {
                  onChoix(categorie.id)
                  setOuvert(false)
                }}
                className="flex w-full items-center gap-2 rounded-xl px-2 py-2 text-left transition hover:bg-surface"
              >
                <Icon name={categorie.icon} size={15} />
                <span className="min-w-0 flex-1 truncate text-[0.85rem] text-ink">{categorie.label}</span>
                <span className="shrink-0 text-[0.68rem] text-ink-muted">
                  {FAMILY_META[categorie.family].label}
                </span>
              </button>
            ))}
          </div>
          <div className="pt-1 text-right">
            <Button variant="ghost" size="sm" onClick={() => setOuvert(false)}>
              Fermer
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

export function PremiereSaisie() {
  const setup = useApp((s) => s.profile.setup)
  const prenom = useApp((s) => s.profile.displayName)
  const terminerPremiereSaisie = useApp((s) => s.terminerPremiereSaisie)

  const [etape, setEtape] = useState(0)
  const [revenus, setRevenus] = useState<Brouillon[]>(() =>
    revenusAmorce(setup).map((categoryId) => ({ categoryId, montant: '' })),
  )
  const [charges, setCharges] = useState<Brouillon[]>(() =>
    chargesAmorce(setup).map((categoryId) => ({ categoryId, montant: '' })),
  )

  const courant = ETAPES[etape]
  const lignes = courant.cle === 'revenus' ? revenus : charges
  const majLignes = courant.cle === 'revenus' ? setRevenus : setCharges

  const totalRevenus = revenus.reduce((somme, ligne) => somme + Math.max(0, Number(ligne.montant) || 0), 0)
  const totalCharges = charges.reduce((somme, ligne) => somme + Math.max(0, Number(ligne.montant) || 0), 0)
  const total = courant.cle === 'revenus' ? totalRevenus : totalCharges
  const peutAvancer = total > 0

  const valider = () => {
    if (etape === 0) {
      setEtape(1)
      return
    }
    terminerPremiereSaisie(
      [...revenus, ...charges]
        .map((ligne) => ({ categoryId: ligne.categoryId, amount: Math.max(0, Number(ligne.montant) || 0) }))
        .filter((ligne) => ligne.amount > 0),
    )
  }

  return (
    <div className="relative min-h-dvh overflow-hidden bg-canvas">
      <Ambient />

      <div className="relative mx-auto flex min-h-dvh w-full max-w-md flex-col px-5 pb-6 pt-8">
        <header className="shrink-0">
          <Logo size="sm" tagline={false} />
          <p className="mt-4 text-[0.72rem] font-semibold uppercase tracking-[0.18em] text-ink-muted">
            Étape {etape + 1} sur 2
          </p>
          <h1 className="mt-1 text-[1.35rem] font-semibold leading-tight text-ink">{courant.titre}</h1>
          <p className="mt-1.5 text-[0.85rem] leading-relaxed text-ink-soft">{courant.sous}</p>

          {/* Barre de progression : deux segments, pas de pourcentage. */}
          <div className="mt-4 flex gap-1.5">
            {ETAPES.map((item, index) => (
              <span
                key={item.cle}
                className={clsx(
                  'h-1 flex-1 rounded-full transition-colors',
                  index <= etape ? 'brand-gradient' : 'bg-surface-2',
                )}
              />
            ))}
          </div>
        </header>

        <main className="mt-6 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={courant.cle}
              initial={{ opacity: 0, x: 14 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -14 }}
              transition={{ duration: 0.18 }}
            >
              <ul className="space-y-2">
                <AnimatePresence initial={false}>
                  {lignes.map((ligne) => (
                    <Ligne
                      key={ligne.categoryId}
                      categoryId={ligne.categoryId}
                      montant={ligne.montant}
                      onMontant={(valeur) =>
                        majLignes((liste) =>
                          liste.map((item) =>
                            item.categoryId === ligne.categoryId ? { ...item, montant: valeur } : item,
                          ),
                        )
                      }
                      onRetirer={() =>
                        majLignes((liste) => liste.filter((item) => item.categoryId !== ligne.categoryId))
                      }
                    />
                  ))}
                </AnimatePresence>
              </ul>

              <Ajout
                flux={courant.cle === 'revenus' ? 'income' : 'charge'}
                exclus={lignes.map((ligne) => ligne.categoryId)}
                onChoix={(categoryId) => majLignes((liste) => [...liste, { categoryId, montant: '' }])}
              />
            </motion.div>
          </AnimatePresence>
        </main>

        <footer className="mt-6 shrink-0 space-y-3">
          <div className="flex items-baseline justify-between rounded-2xl border border-line bg-surface px-4 py-3">
            <span className="text-[0.8rem] text-ink-soft">
              {courant.cle === 'revenus' ? 'Total des rentrées' : 'Total des charges'}
            </span>
            <span className="tabular text-[1.05rem] font-semibold text-ink">{euro(total)}</span>
          </div>

          {!peutAvancer && (
            <p className="flex items-start gap-2 text-[0.78rem] leading-relaxed text-ink-muted">
              <Icon name="Info" size={14} className="mt-0.5 shrink-0" />
              <span>
                {courant.cle === 'revenus'
                  ? 'Indiquez au moins une rentrée d’argent pour continuer.'
                  : 'Indiquez au moins une charge pour continuer.'}
              </span>
            </p>
          )}

          <div className="flex gap-2">
            {etape > 0 && (
              <Button variant="outline" icon="ChevronLeft" onClick={() => setEtape(0)}>
                Retour
              </Button>
            )}
            <Button full={etape === 0} disabled={!peutAvancer} className="flex-1" onClick={valider}>
              {etape === 0 ? 'Continuer' : 'Ouvrir mon mois'}
            </Button>
          </div>

          <p className="text-center text-[0.72rem] leading-relaxed text-ink-muted">
            {prenom ? `${prenom}, ces` : 'Ces'} montants servent de point de départ : vous les modifierez à tout
            moment dans « Mon mois », et ils préremplissent déjà les mois suivants.
          </p>
        </footer>
      </div>
    </div>
  )
}
