import { useCallback, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import clsx from 'clsx'
import { useApp } from '../store/useApp'
import { FAMILY_META } from '../domain/categories'
import type { Family, Setup } from '../domain/types'
import { Ambient, Button } from '../components/ui/primitives'
import { Icon } from '../components/Icon'
import { Logo } from '../components/Logo'
import { useBoutonRetour } from '../lib/useBoutonRetour'

/**
 * Questionnaire d'arrivée, en six étapes.
 *
 * Le cahier des charges le décrit précisément : situation, revenus, charges,
 * dépenses, rythme, préférences. Chaque écran porte sa barre de progression
 * « n / 6 » et la même promesse — « Vos choix restent modifiables » — parce
 * qu'un questionnaire dont on croit les réponses définitives se remplit mal.
 *
 * Rien n'est obligatoire sauf ce qui sert vraiment : on peut traverser les
 * six étapes en acceptant les valeurs par défaut.
 */

const ETAPES = ['Votre situation', 'Vos revenus', 'Vos charges', 'Vos dépenses', 'Votre rythme', 'Vos préférences']

const TRANCHES = ['18-25 ans', '26-39 ans', '40-54 ans', '55-69 ans', '70 ans et plus']

const REVENUS: { id: string; label: string; icon: string }[] = [
  { id: 'salaire', label: 'Salaire', icon: 'Wallet' },
  { id: 'independant', label: 'Activité indépendante', icon: 'Terminal' },
  { id: 'aides', label: 'Aides et allocations', icon: 'Baby' },
  { id: 'pension', label: 'Pension ou retraite', icon: 'Palmtree' },
  { id: 'locatif', label: 'Revenus locatifs', icon: 'Building2' },
  { id: 'autres', label: 'Autres revenus', icon: 'Plus' },
]

const CHARGES: { id: Family | string; label: string; icon: string }[] = [
  { id: 'logement', label: 'Logement', icon: 'House' },
  { id: 'services', label: 'Eau et énergie', icon: 'Zap' },
  { id: 'telecom', label: 'Téléphone et internet', icon: 'Wifi' },
  { id: 'assurances', label: 'Assurances', icon: 'ShieldCheck' },
  { id: 'dettes', label: 'Crédits et dettes', icon: 'CreditCard' },
  { id: 'abonnements', label: 'Abonnements', icon: 'Repeat' },
  { id: 'impots', label: 'Impôts et taxes', icon: 'Landmark' },
  { id: 'autres', label: 'Autres charges', icon: 'Plus' },
]

const DEPENSES_QUOTIDIEN: { id: Family; label: string; icon: string }[] = [
  { id: 'alimentation', label: 'Courses', icon: 'ShoppingBasket' },
  { id: 'transport', label: 'Transports', icon: 'Car' },
  { id: 'sante', label: 'Santé', icon: 'HeartPulse' },
  { id: 'vetements', label: 'Vêtements', icon: 'ShoppingBag' },
  { id: 'loisirs', label: 'Loisirs', icon: 'Ticket' },
  { id: 'voyages', label: 'Vacances', icon: 'Plane' },
]

const DEPENSES_ENFANTS: { id: Family | string; label: string; icon: string }[] = [
  { id: 'education', label: 'École et cantine', icon: 'GraduationCap' },
  { id: 'enfants', label: 'Activités des enfants', icon: 'Bike' },
  { id: 'garde', label: 'Garde d’enfants', icon: 'Baby' },
]

const RYTHMES: { id: Setup['rhythm']; label: string; detail: string; icon: string }[] = [
  { id: 'quotidien', label: 'Tous les jours', detail: 'Noter mes dépenses au fil de l’eau.', icon: 'Sun' },
  { id: 'hebdomadaire', label: 'Chaque semaine', detail: 'Faire un point en 5 à 10 minutes.', icon: 'CalendarDays' },
  { id: 'mensuel', label: 'Chaque mois', detail: 'Préparer le mois et consulter mon bilan.', icon: 'CalendarRange' },
  { id: 'ponctuel', label: 'Ponctuellement', detail: 'Faire le point quand j’en ai besoin.', icon: 'Hourglass' },
]

const PRESENTATIONS: { id: Setup['presentation']; label: string; detail: string }[] = [
  { id: 'essentiel', label: 'Essentiel', detail: 'Les informations principales.' },
  { id: 'anticipation', label: 'Anticipation', detail: 'Les dépenses à venir plus en évidence.' },
  { id: 'detail', label: 'Détail', detail: 'Mes catégories et leur suivi.' },
]

const PARTAGES: { id: NonNullable<Setup['sharing']>; label: string; detail: string }[] = [
  { id: 'moitie', label: 'Moitié-moitié', detail: 'Chacun paie la même part.' },
  { id: 'prorata', label: 'Au prorata des revenus', detail: 'Chacun paie à hauteur de ce qu’il gagne.' },
  { id: 'montant_fixe', label: 'Montant fixe', detail: 'Chacun verse une somme convenue.' },
]

const anim = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, y: -12 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] as const },
}

/** Case à cocher pleine largeur, pensée pour le pouce. */
function Case({
  actif,
  icon,
  label,
  detail,
  onClick,
}: {
  actif: boolean
  icon?: string
  label: string
  detail?: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={clsx(
        'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition',
        actif ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-line-strong',
      )}
    >
      {icon && (
        <span
          className={clsx(
            'grid size-9 shrink-0 place-items-center rounded-xl',
            actif ? 'bg-brand text-on-accent' : 'bg-surface-2 text-ink-soft',
          )}
        >
          <Icon name={icon} size={17} />
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className={clsx('block text-[0.9rem] font-semibold leading-tight', actif ? 'text-brand-deep' : 'text-ink')}>
          {label}
        </span>
        {detail && <span className="mt-0.5 block text-[0.76rem] leading-snug text-ink-muted">{detail}</span>}
      </span>
      <span
        className={clsx(
          'grid size-5 shrink-0 place-items-center rounded-md border',
          actif ? 'border-brand bg-brand text-on-accent' : 'border-line-strong',
        )}
        aria-hidden
      >
        {actif && <Icon name="Check" size={13} />}
      </span>
    </button>
  )
}

/** Un seul choix parmi plusieurs : même dessin, pastille ronde. */
function Option({ actif, label, detail, onClick }: { actif: boolean; label: string; detail?: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={actif}
      className={clsx(
        'flex w-full items-center gap-3 rounded-2xl border p-3 text-left transition',
        actif ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:border-line-strong',
      )}
    >
      <span className="min-w-0 flex-1">
        <span className={clsx('block text-[0.9rem] font-semibold leading-tight', actif ? 'text-brand-deep' : 'text-ink')}>
          {label}
        </span>
        {detail && <span className="mt-0.5 block text-[0.76rem] leading-snug text-ink-muted">{detail}</span>}
      </span>
      <span
        className={clsx(
          'grid size-5 shrink-0 place-items-center rounded-full border',
          actif ? 'border-brand' : 'border-line-strong',
        )}
        aria-hidden
      >
        {actif && <span className="block size-2.5 rounded-full bg-brand" />}
      </span>
    </button>
  )
}

export function Setup6() {
  const completeSetup = useApp((s) => s.completeSetup)
  const annuler = useApp((s) => s.cancelSignUp)
  const profile = useApp((s) => s.profile)
  const petitsDefis = useApp((s) => s.petitsDefis)
  const setPetitsDefis = useApp((s) => s.setPetitsDefis)

  const [etape, setEtape] = useState(0)
  const [prenom, setPrenom] = useState(profile.displayName)
  const [reponses, setReponses] = useState<Setup>({
    scope: 'personnel',
    couple: false,
    childrenCount: 0,
    incomeKinds: ['salaire'],
    incomeStability: 'stable',
    chargeFamilies: ['logement', 'services', 'telecom'],
    expenseFamilies: ['alimentation', 'transport'],
    rhythm: 'hebdomadaire',
    presentation: 'essentiel',
    country: 'FR',
    taxEstimate: false,
    sharing: null,
  })

  // Le bouton retour du téléphone fait la même chose que celui de l'écran :
  // une étape en arrière, et à la première, l'abandon.
  const reculer = useCallback(() => {
    setEtape((v) => {
      if (v === 0) {
        annuler()
        return 0
      }
      return v - 1
    })
  }, [annuler])
  useBoutonRetour(true, reculer)

  const maj = <K extends keyof Setup>(cle: K, valeur: Setup[K]) =>
    setReponses((r) => ({ ...r, [cle]: valeur }))

  const bascule = (cle: 'incomeKinds' | 'chargeFamilies' | 'expenseFamilies', id: string) =>
    setReponses((r) => ({
      ...r,
      [cle]: r[cle].includes(id) ? r[cle].filter((x) => x !== id) : [...r[cle], id],
    }))

  const peutAvancer =
    etape === 0 ? prenom.trim().length > 0 : etape === 1 ? reponses.incomeKinds.length > 0 : true

  function terminer() {
    completeSetup({
      displayName: prenom,
      setup: { ...reponses, completedAt: new Date().toISOString() },
    })
  }

  return (
    <>
      <Ambient />
      <div className="pad-safe-top pad-safe-x pad-safe-bottom [--pad-x:1.25rem] [--pad-bottom:1.25rem] relative z-10 mx-auto flex min-h-dvh w-full max-w-lg flex-col">
        <div className="flex items-center justify-between gap-3 py-4">
          <Logo size="sm" tagline={false} />
          <span className="tabular shrink-0 text-[0.78rem] font-semibold text-ink-muted">{etape + 1} / 6</span>
        </div>

        {/* Barre de progression continue, comme sur les maquettes. */}
        <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
          <motion.span
            className="block h-full rounded-full bg-brand"
            animate={{ width: `${((etape + 1) / 6) * 100}%` }}
            transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          />
        </div>

        <div className="flex flex-1 flex-col justify-center py-5">
          <AnimatePresence mode="wait">
            <motion.div key={etape} {...anim} className="flex flex-col gap-4">
              <div>
                <p className="eyebrow">{ETAPES[etape]}</p>
                <h1 className="mt-1 font-display text-[1.6rem] leading-tight text-ink">{TITRES[etape]}</h1>
                <p className="mt-1 text-[0.86rem] text-ink-soft">{SOUS_TITRES[etape]}</p>
              </div>

              {/* 1 — Votre situation */}
              {etape === 0 && (
                <div className="flex flex-col gap-3">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[0.8rem] font-semibold text-ink-soft">Votre prénom</span>
                    <input
                      autoFocus
                      value={prenom}
                      onChange={(event) => setPrenom(event.target.value)}
                      placeholder="Camille"
                      className="rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                  <label className="flex flex-col gap-1.5">
                    <span className="text-[0.8rem] font-semibold text-ink-soft">
                      Votre tranche d’âge <span className="font-normal text-ink-muted">· facultatif</span>
                    </span>
                    <select
                      value={reponses.ageRange ?? ''}
                      onChange={(event) => maj('ageRange', event.target.value || undefined)}
                      className="rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-brand"
                    >
                      <option value="">Préfère ne pas dire</option>
                      {TRANCHES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </label>
                  <p className="text-[0.8rem] font-semibold text-ink-soft">Quel budget souhaitez-vous suivre ?</p>
                  <Option
                    actif={reponses.scope === 'personnel'}
                    label="Mon budget personnel"
                    onClick={() => setReponses((r) => ({ ...r, scope: 'personnel', sharing: null }))}
                  />
                  <Option
                    actif={reponses.scope === 'foyer'}
                    label="Le budget de mon foyer"
                    onClick={() => setReponses((r) => ({ ...r, scope: 'foyer', sharing: r.sharing ?? 'moitie' }))}
                  />
                  {reponses.scope === 'foyer' && (
                    <>
                      {/* Vivre à deux change le partage des charges et les parts fiscales. */}
                      <p className="text-[0.8rem] font-semibold text-ink-soft">Vivez-vous en couple ?</p>
                      <Option
                        actif={reponses.couple === true}
                        label="Oui, à deux"
                        onClick={() => maj('couple', true)}
                      />
                      <Option
                        actif={reponses.couple === false}
                        label="Non, je vis seul·e"
                        onClick={() => maj('couple', false)}
                      />
                      <label className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-3 py-2.5">
                        <span className="text-[0.86rem] text-ink">Enfants à charge</span>
                        <input
                          type="number"
                          min={0}
                          max={12}
                          value={reponses.childrenCount}
                          onChange={(event) => maj('childrenCount', Math.max(0, Number(event.target.value)))}
                          className="tabular w-20 rounded-lg border border-line bg-surface-2 px-2 py-1.5 text-right text-ink outline-none focus:border-brand"
                        />
                      </label>
                      <p className="text-[0.8rem] font-semibold text-ink-soft">
                        Comment partagez-vous les charges communes ?
                      </p>
                      {PARTAGES.map((p) => (
                        <Option
                          key={p.id}
                          actif={reponses.sharing === p.id}
                          label={p.label}
                          detail={p.detail}
                          onClick={() => maj('sharing', p.id)}
                        />
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* 2 — Vos revenus */}
              {etape === 1 && (
                <div className="flex flex-col gap-2">
                  {REVENUS.map((r) => (
                    <Case
                      key={r.id}
                      actif={reponses.incomeKinds.includes(r.id)}
                      icon={r.icon}
                      label={r.label}
                      onClick={() => bascule('incomeKinds', r.id)}
                    />
                  ))}
                  <p className="mt-2 text-[0.8rem] font-semibold text-ink-soft">
                    Vos revenus sont-ils réguliers ?
                  </p>
                  {(
                    [
                      { id: 'stable' as const, label: 'Plutôt stables' },
                      { id: 'variable' as const, label: 'Variables selon les mois' },
                      { id: 'mixte' as const, label: 'Une partie stable, une partie variable' },
                    ]
                  ).map((o) => (
                    <Option
                      key={o.id}
                      actif={reponses.incomeStability === o.id}
                      label={o.label}
                      onClick={() => maj('incomeStability', o.id)}
                    />
                  ))}
                </div>
              )}

              {/* 3 — Vos charges */}
              {etape === 2 && (
                <div className="flex flex-col gap-2">
                  {CHARGES.map((c) => (
                    <Case
                      key={c.id}
                      actif={reponses.chargeFamilies.includes(c.id)}
                      icon={c.icon}
                      label={c.label}
                      onClick={() => bascule('chargeFamilies', c.id)}
                    />
                  ))}
                  <p className="mt-1 text-[0.78rem] text-ink-muted">
                    Vous ajouterez les montants et les dates ensuite.
                  </p>
                </div>
              )}

              {/* 4 — Vos dépenses */}
              {etape === 3 && (
                <div className="flex flex-col gap-2">
                  <p className="text-[0.8rem] font-semibold text-ink-soft">Au quotidien</p>
                  {DEPENSES_QUOTIDIEN.map((d) => (
                    <Case
                      key={d.id}
                      actif={reponses.expenseFamilies.includes(d.id)}
                      icon={d.icon}
                      label={FAMILY_META[d.id]?.label ?? d.label}
                      onClick={() => bascule('expenseFamilies', d.id)}
                    />
                  ))}
                  {reponses.childrenCount > 0 && (
                    <>
                      <p className="mt-2 text-[0.8rem] font-semibold text-ink-soft">Pour vos enfants</p>
                      {DEPENSES_ENFANTS.map((d) => (
                        <Case
                          key={d.id}
                          actif={reponses.expenseFamilies.includes(d.id)}
                          icon={d.icon}
                          label={d.label}
                          onClick={() => bascule('expenseFamilies', d.id)}
                        />
                      ))}
                    </>
                  )}
                </div>
              )}

              {/* 5 — Votre rythme */}
              {etape === 4 && (
                <div className="flex flex-col gap-2">
                  {RYTHMES.map((r) => (
                    <Option
                      key={r.id}
                      actif={reponses.rhythm === r.id}
                      label={r.label}
                      detail={r.detail}
                      onClick={() => maj('rhythm', r.id)}
                    />
                  ))}
                  <label className="mt-2 flex flex-col gap-1.5">
                    <span className="text-[0.8rem] font-semibold text-ink-soft">
                      Mon moment préféré <span className="font-normal text-ink-muted">· facultatif</span>
                    </span>
                    <input
                      value={reponses.moment ?? ''}
                      onChange={(event) => maj('moment', event.target.value || undefined)}
                      placeholder="Dimanche soir"
                      className="rounded-xl border border-line bg-surface px-4 py-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                </div>
              )}

              {/* 6 — Vos préférences */}
              {etape === 5 && (
                <div className="flex flex-col gap-2">
                  <p className="text-[0.8rem] font-semibold text-ink-soft">
                    Quelle présentation préférez-vous ?
                  </p>
                  {PRESENTATIONS.map((p) => (
                    <Option
                      key={p.id}
                      actif={reponses.presentation === p.id}
                      label={p.label}
                      detail={p.detail}
                      onClick={() => maj('presentation', p.id)}
                    />
                  ))}

                  <Interrupteur
                    actif={reponses.taxEstimate}
                    label="Estimer mon impôt sur le revenu"
                    detail="Une estimation indicative, pour la France. Jamais un calcul fiscal officiel."
                    onToggle={() => maj('taxEstimate', !reponses.taxEstimate)}
                  />
                  <Interrupteur
                    actif={petitsDefis}
                    label="Afficher de petits défis"
                    detail="Des quêtes et un jardin qui pousse, pour entretenir l’habitude."
                    onToggle={() => setPetitsDefis(!petitsDefis)}
                  />
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex flex-col gap-2 pt-2">
          <Button
            size="lg"
            full
            iconRight="ArrowRight"
            disabled={!peutAvancer}
            onClick={() => (etape === 5 ? terminer() : setEtape((v) => v + 1))}
          >
            {etape === 5 ? 'Créer mon interface' : 'Continuer'}
          </Button>
          {/*
            Le retour existe à toutes les étapes, y compris la première, où il
            ramène à l'écran de connexion. Sans lui, toucher « Créer un
            compte » enfermait : plus aucun moyen de revenir en arrière, pas
            même le bouton du téléphone, l'application n'ayant pas d'historique
            de navigation à ce stade.
          */}
          <Button
            variant="ghost"
            size="sm"
            full
            icon="ArrowLeft"
            onClick={() => (etape === 0 ? annuler() : setEtape((v) => v - 1))}
          >
            {etape === 0 ? 'Annuler' : 'Retour'}
          </Button>
          <p className="text-center text-[0.72rem] text-ink-muted">Vos choix restent modifiables.</p>
        </div>
      </div>
    </>
  )
}

function Interrupteur({
  actif,
  label,
  detail,
  onToggle,
}: {
  actif: boolean
  label: string
  detail: string
  onToggle: () => void
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={actif}
      className="mt-1 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3 text-left"
    >
      <span className="min-w-0 flex-1">
        <span className="block text-[0.9rem] font-semibold leading-tight text-ink">{label}</span>
        <span className="mt-0.5 block text-[0.76rem] leading-snug text-ink-muted">{detail}</span>
      </span>
      <span
        className={clsx(
          'relative block h-6 w-11 shrink-0 rounded-full transition',
          actif ? 'bg-mint' : 'bg-line-strong',
        )}
        aria-hidden
      >
        <motion.span
          className="absolute top-0.5 block size-5 rounded-full bg-surface shadow-soft"
          animate={{ left: actif ? 22 : 2 }}
          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
        />
      </span>
    </button>
  )
}

const TITRES = [
  'Un espace qui vous ressemble',
  'Vos entrées d’argent',
  'Les charges à prévoir',
  'Vos dépenses du quotidien',
  'Un budget à votre rythme',
  'Votre accueil, à votre façon',
]

const SOUS_TITRES = [
  'Commençons par votre situation.',
  'Sélectionnez vos sources de revenus.',
  'Quels postes reviennent régulièrement ?',
  'Choisissez les enveloppes utiles à votre foyer.',
  'Quand souhaitez-vous faire le point ?',
  'Personnalisez votre expérience.',
]
