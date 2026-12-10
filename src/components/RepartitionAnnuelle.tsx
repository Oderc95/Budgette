import { motion } from 'framer-motion'
import { useApp } from '../store/useApp'
import { Card } from './ui/primitives'
import { summarize } from '../domain/budget'
import { euro } from '../lib/format'

/**
 * Répartition des revenus cumulés sur l'année, en anneau.
 *
 * Le cahier des charges veut que cet écran « distingue les résultats des mois
 * clôturés des montants encore susceptibles d'évoluer pendant le mois en
 * cours » : le mois en cours est donc compté, mais annoncé comme tel.
 *
 * La note du bas n'est pas décorative. Le reste non affecté n'est pas un
 * solde bancaire : c'est la part des revenus qu'aucun poste n'a réclamée, sur
 * les mois suivis. Sans cette précision, un utilisateur lirait « 3 555 € » et
 * irait les chercher sur son compte.
 */

/** Les cinq parts de l'anneau, dans l'ordre de la maquette. */
const PARTS = [
  { id: 'charges', label: 'Charges et dépenses', couleur: 'var(--c-brand)' },
  { id: 'dettes', label: 'Dettes remboursées', couleur: 'var(--c-berry)' },
  { id: 'epargne', label: 'Épargne versée', couleur: 'var(--c-mint)' },
  { id: 'provisions', label: 'Provisions versées', couleur: 'var(--c-amber)' },
  { id: 'reste', label: 'Reste disponible', couleur: 'var(--c-border-strong)' },
] as const

export function RepartitionAnnuelle({ annee }: { annee: number }) {
  const budgets = useApp((s) => s.budgets)

  const mois = budgets.filter((b) => b.month.startsWith(String(annee)) && b.lines.length > 0)
  if (mois.length === 0) return null

  const cumuls = mois.reduce(
    (total, budget) => {
      const r = summarize(budget, budget.month)
      total.revenus += r.totals.income
      total.charges += r.totals.charge + r.totals.envelope
      total.dettes += r.totals.debt
      total.epargne += r.totals.saving
      total.provisions += r.totals.provision
      return total
    },
    { revenus: 0, charges: 0, dettes: 0, epargne: 0, provisions: 0 },
  )

  const affecte = cumuls.charges + cumuls.dettes + cumuls.epargne + cumuls.provisions
  const valeurs: Record<string, number> = {
    charges: cumuls.charges,
    dettes: cumuls.dettes,
    epargne: cumuls.epargne,
    provisions: cumuls.provisions,
    reste: Math.max(0, cumuls.revenus - affecte),
  }

  const enCours = mois.some((b) => !b.closed)
  const premier = mois[0].month.slice(5)
  const dernier = mois[mois.length - 1].month.slice(5)

  /*
   * Géométrie de l'anneau. Un seul cercle par part, dessiné comme un segment
   * de pointillé : pas de calcul d'arcs, pas d'arrondis qui ne se referment
   * pas. Les positions sont calculées ici, avant le rendu, plutôt
   * qu'accumulées dans le `map` — un compteur qui avance pendant le rendu
   * donne des résultats différents selon le nombre de passes.
   */
  const RAYON = 54
  const CIRCONFERENCE = 2 * Math.PI * RAYON

  const segments = PARTS.reduce<
    { id: string; couleur: string; longueur: number; decalage: number }[]
  >((acc, part) => {
    const longueur = (valeurs[part.id] / Math.max(1, cumuls.revenus)) * CIRCONFERENCE
    const precedent = acc.at(-1)
    const debut = precedent ? precedent.decalage * -1 + precedent.longueur : 0
    acc.push({ id: part.id, couleur: part.couleur, longueur, decalage: -debut })
    return acc
  }, [])

  return (
    <Card>
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 pb-1 pt-4">
        <h2 className="font-display text-[1.1rem] leading-tight text-ink">
          Comment mes revenus sont-ils répartis ?
        </h2>
        {enCours && <span className="chip bg-brand-soft text-brand-deep">Mois en cours inclus</span>}
      </div>
      <p className="px-5 text-[0.78rem] text-ink-muted">
        Cumuls de {MOIS_LONGS[Number(premier) - 1]} à {MOIS_LONGS[Number(dernier) - 1]} {annee}
      </p>

      <div className="flex flex-col items-center gap-5 px-5 py-4 sm:flex-row sm:items-center">
        <svg viewBox="0 0 140 140" className="size-[9.5rem] shrink-0 -rotate-90" role="img" aria-label="Répartition des revenus cumulés">
          <circle cx="70" cy="70" r={RAYON} fill="none" stroke="var(--c-surface-2)" strokeWidth="18" />
          {segments.map((segment) =>
            segment.longueur <= 0 ? null : (
              <motion.circle
                key={segment.id}
                cx="70"
                cy="70"
                r={RAYON}
                fill="none"
                stroke={segment.couleur}
                strokeWidth="18"
                strokeDasharray={`${segment.longueur} ${CIRCONFERENCE}`}
                initial={{ strokeDashoffset: segment.decalage + segment.longueur }}
                whileInView={{ strokeDashoffset: segment.decalage }}
                viewport={{ once: true }}
                transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
              />
            ),
          )}
          <g className="rotate-90" style={{ transformOrigin: '70px 70px' }}>
            <text x="70" y="64" textAnchor="middle" className="fill-[var(--c-text-muted)] text-[0.52rem]">
              Revenus cumulés
            </text>
            <text
              x="70"
              y="80"
              textAnchor="middle"
              className="tabular fill-[var(--c-text)] font-display text-[0.95rem] font-semibold"
            >
              {euro(cumuls.revenus)}
            </text>
          </g>
        </svg>

        <ul className="flex w-full min-w-0 flex-col gap-1.5">
          {PARTS.map((part) => (
            <li key={part.id} className="flex items-center gap-2.5">
              <span className="block size-2.5 shrink-0 rounded-full" style={{ background: part.couleur }} />
              <span className="min-w-0 flex-1 text-[0.84rem] leading-snug text-ink-soft">{part.label}</span>
              <span className="tabular shrink-0 text-[0.86rem] font-semibold text-ink">
                {euro(valeurs[part.id])}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <p className="border-t border-line px-5 py-3 text-[0.72rem] leading-snug text-ink-muted">
        Répartition des revenus cumulés, hors reports et financements. Le reste non affecté ne
        représente pas un solde bancaire.
      </p>
    </Card>
  )
}

const MOIS_LONGS = [
  'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
  'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre',
]
