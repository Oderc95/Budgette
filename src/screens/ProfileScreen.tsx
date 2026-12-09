import clsx from 'clsx'
import { Link } from 'react-router-dom'
import { useApp, type ThemeChoice } from '../store/useApp'
import { STRATEGIES, STRATEGY_BY_ID } from '../domain/strategy'
import { Button, Card, CardHeader, Chip, Progress } from '../components/ui/primitives'
import { completude, premiersPas } from '../domain/progression'
import { Icon } from '../components/Icon'
import { Avatar } from '../components/Avatar'
import { EMBLEMES } from '../lib/emblemes'
import { CATEGORY_BY_ID } from '../domain/categories'
import { estimerImpot } from '../domain/impot'
import type { Setup } from '../domain/types'
import { dateLabel, euro } from '../lib/format'

const THEMES: { value: ThemeChoice; label: string; icon: string }[] = [
  { value: 'system', label: 'Système', icon: 'Monitor' },
  { value: 'light', label: 'Clair', icon: 'Sun' },
  { value: 'dark', label: 'Sombre', icon: 'Moon' },
]

/** Droits ouverts par le RGPD, exposés directement dans l'interface. */
const RIGHTS = [
  { icon: 'ArrowDownFromLine', title: 'Exporter mes données', body: 'Recevoir l’intégralité de vos saisies dans un format lisible et réutilisable (article 20).' },
  { icon: 'PenLine', title: 'Corriger mes données', body: 'Toutes vos saisies sont modifiables directement dans l’app (article 16).' },
  { icon: 'X', title: 'Supprimer mon compte', body: 'Effacement définitif sous 30 jours, sauvegardes comprises (article 17).' },
  { icon: 'Lock', title: 'Limiter le traitement', body: 'Suspendre l’usage de vos données sans supprimer le compte (article 18).' },
]

export function ProfileScreen() {
  const profile = useApp((s) => s.profile)
  const theme = useApp((s) => s.theme)
  const setTheme = useApp((s) => s.setTheme)
  const signOut = useApp((s) => s.signOut)
  const resetDemo = useApp((s) => s.resetDemo)
  const pushToast = useApp((s) => s.pushToast)
  const setStrategy = useApp((s) => s.setStrategy)
  const setDisplayName = useApp((s) => s.setDisplayName)
  const setAvatar = useApp((s) => s.setAvatar)
  const petitsDefis = useApp((s) => s.petitsDefis)
  const setPetitsDefis = useApp((s) => s.setPetitsDefis)
  const budgets = useApp((s) => s.budgets)
  const pockets = useApp((s) => s.pockets)
  const setup = profile.setup

  /*
   * Revenu annuel estimé pour le calcul de l'impôt : la moyenne mensuelle des
   * mois saisis, ramenée à douze. Les mois à zéro sont écartés — ils tirent
   * la moyenne vers le bas sans rien dire du revenu réel —, et le report de
   * fin de mois aussi : ce n'est pas un revenu, c'est de l'argent déjà gagné
   * le mois d'avant.
   */
  const moisAvecRevenu = budgets
    .map((b) =>
      b.lines
        .filter((l) => l.categoryId !== 'inc_carryover' && CATEGORY_BY_ID[l.categoryId]?.flow === 'income')
        .reduce((somme, l) => somme + l.amount, 0),
    )
    .filter((total) => total > 0)
  const revenuAnnuel =
    moisAvecRevenu.length > 0
      ? Math.round((moisAvecRevenu.reduce((a, b) => a + b, 0) / moisAvecRevenu.length) * 12)
      : 0
  const goals = useApp((s) => s.goals)
  const activeMonth = useApp((s) => s.activeMonth)
  const strategyId = profile.strategyId

  const strategy = STRATEGY_BY_ID[strategyId]

  const etat = { budgets, goals, profile, activeMonth, pockets }
  const part = completude(etat)
  const restant = premiersPas(etat).filter((p) => !p.fait)

  return (
    <div className="flex flex-col gap-5">
      <header>
        <p className="eyebrow">Profil</p>
        <h1 className="mt-1 font-display text-[2rem] leading-tight text-ink">Réglages et données</h1>
      </header>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Votre compte" icon="Users" tone="mint" />
          <div className="px-5 pb-5">
            <div className="flex items-center gap-4">
              <Avatar avatar={profile.avatar} displayName={profile.displayName} size={56} className="rounded-2xl" />
              <div className="min-w-0 flex-1">
                {/*
                  Le nom se modifie sur place. C'est le seul champ du compte que
                  le prototype sait vraiment enregistrer, et c'est aussi le
                  premier pas à franchir : il doit être atteignable ici.
                */}
                <input
                  value={profile.displayName}
                  onChange={(event) => setDisplayName(event.target.value)}
                  placeholder="Votre prénom"
                  aria-label="Votre prénom"
                  className="w-full rounded-lg border border-transparent bg-transparent font-display text-xl leading-tight text-ink outline-none transition hover:border-line focus:border-brand"
                />
                <p className="truncate text-[0.85rem] text-ink-muted">{profile.email || 'Adresse à renseigner'}</p>
                <p className="mt-1 flex flex-wrap items-center gap-1.5">
                  <Chip tone={profile.role === 'admin' ? 'orchid' : 'mint'} icon={profile.role === 'admin' ? 'Shield' : 'Leaf'}>
                    {profile.role === 'admin' ? 'Administrateur' : 'Membre'}
                  </Chip>
                  <Chip tone="indigo" icon="CalendarDays">
                    Depuis le {dateLabel(profile.createdAt)}
                  </Chip>
                </p>
              </div>
            </div>

            {/* Emblème : facultatif, et sans téléversement. */}
            <div className="mt-4">
              <p className="text-[0.8rem] font-semibold text-ink-soft">Votre emblème</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setAvatar(undefined)}
                  aria-pressed={!profile.avatar}
                  aria-label="Utiliser mon initiale"
                  className={clsx(
                    'grid size-10 place-items-center rounded-full border-2 transition',
                    !profile.avatar ? 'border-brand' : 'border-transparent hover:border-line-strong',
                  )}
                >
                  <Avatar displayName={profile.displayName} size={34} />
                </button>
                {EMBLEMES.map((embleme) => (
                  <button
                    key={embleme.id}
                    type="button"
                    onClick={() => setAvatar(embleme.id)}
                    aria-pressed={profile.avatar === embleme.id}
                    aria-label={`Emblème ${embleme.id}`}
                    className={clsx(
                      'grid size-10 place-items-center rounded-full border-2 transition',
                      profile.avatar === embleme.id ? 'border-brand' : 'border-transparent hover:border-line-strong',
                    )}
                  >
                    <Avatar avatar={embleme.id} displayName={profile.displayName} size={34} />
                  </button>
                ))}
              </div>
            </div>

            {/* Complétude : la même liste qu'à l'accueil, donc les deux ne
                peuvent pas se contredire. */}
            <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-3.5">
              <p className="flex items-baseline justify-between text-[0.82rem] font-semibold text-ink">
                Compte complété
                <span className="tabular font-display text-lg text-brand-deep">{Math.round(part * 100)} %</span>
              </p>
              <div className="mt-2">
                <Progress value={part} tone="brand" height={6} label="Complétude du compte" />
              </div>
              {restant.length > 0 && (
                <p className="mt-2 text-[0.76rem] leading-snug text-ink-muted">
                  Il reste à {restant.map((p) => p.label.toLowerCase()).join(', ')}.
                </p>
              )}
            </div>

            <div className="mt-4 flex flex-col gap-2">
              <Button variant="outline" full icon="Lock">
                Changer le mot de passe
              </Button>
              <Button variant="outline" full icon="ShieldCheck">
                Activer la double authentification
              </Button>
              <Button variant="ghost" full icon="LogOut" onClick={signOut}>
                Se déconnecter
              </Button>
            </div>
          </div>
        </Card>

        {/*
          Synthèse de ce que le questionnaire a appris. Le cahier des charges
          la décrit bloc par bloc : la situation, l'organisation financière,
          le rythme, et l'estimation de l'impôt. Sans questionnaire rempli,
          l'invitation à le faire prend leur place — une page de réglages
          vide n'apprend rien.
        */}
        <Card>
          <CardHeader
            title={setup ? 'Configuration terminée' : 'Compléter mon profil'}
            hint={
              setup
                ? 'Vous pouvez actualiser vos informations à tout moment.'
                : 'Quelques questions pour adapter l’application à votre situation.'
            }
            icon={setup ? 'CheckCircle2' : 'AlertCircle'}
            tone={setup ? 'mint' : 'amber'}
          />
          <div className="px-5 pb-5">
            {setup ? (
              <>
                <dl className="flex flex-col divide-y divide-line">
                  <Ligne terme="Budget" definition={setup.scope === 'foyer' ? 'Familial' : 'Personnel'} />
                  {setup.ageRange && <Ligne terme="Tranche d’âge" definition={setup.ageRange} />}
                  {setup.scope === 'foyer' && (
                    <>
                      <Ligne
                        terme="Foyer"
                        definition={
                          setup.childrenCount > 0
                            ? `${setup.childrenCount} enfant${setup.childrenCount > 1 ? 's' : ''} à charge`
                            : 'Sans enfant à charge'
                        }
                      />
                      <Ligne terme="Partage des charges" definition={PARTAGE_LABEL[setup.sharing ?? 'moitie']} />
                    </>
                  )}
                  <Ligne terme="Revenus" definition={`${setup.incomeKinds.length} source(s) · ${STABILITE[setup.incomeStability]}`} />
                  <Ligne terme="Charges suivies" definition={`${setup.chargeFamilies.length} famille(s)`} />
                  <Ligne terme="Dépenses suivies" definition={`${setup.expenseFamilies.length} enveloppe(s)`} />
                  <Ligne
                    terme="Rythme de suivi"
                    definition={RYTHME_LABEL[setup.rhythm] + (setup.moment ? ` · ${setup.moment}` : '')}
                  />
                  <Ligne terme="Présentation" definition={PRESENTATION_LABEL[setup.presentation]} />
                </dl>

                <EstimationFiscale setup={setup} revenuAnnuel={revenuAnnuel} />
              </>
            ) : (
              <p className="text-[0.86rem] leading-relaxed text-ink-soft">
                Le questionnaire n’a pas encore été rempli. Il tient en six étapes et décide de ce que
                l’application met en avant : vos revenus, vos charges, votre rythme.
              </p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Apparence" hint="Suit votre système par défaut" icon="Sun" tone="amber" />
          <div className="px-5 pb-5">
            <div className="grid grid-cols-3 gap-2">
              {THEMES.map((item) => (
                <button
                  key={item.value}
                  type="button"
                  onClick={() => setTheme(item.value)}
                  className={clsx(
                    'flex flex-col items-center gap-2 rounded-2xl border p-4 transition',
                    theme === item.value ? 'border-brand bg-brand-soft text-brand-deep' : 'border-line bg-surface text-ink-soft hover:bg-surface-2',
                  )}
                >
                  <Icon name={item.icon} size={19} />
                  <span className="text-[0.82rem] font-semibold">{item.label}</span>
                </button>
              ))}
            </div>

            {/*
              L'interrupteur du cahier des charges. Il décide si quêtes et
              jardin figurent parmi les destinations : sans lui, les deux
              écrans seraient inatteignables.
            */}
            <button
              type="button"
              onClick={() => setPetitsDefis(!petitsDefis)}
              aria-pressed={petitsDefis}
              className="mt-4 flex w-full items-center gap-3 rounded-2xl border border-line bg-surface p-3.5 text-left"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-[0.88rem] font-semibold text-ink">Afficher de petits défis</span>
                <span className="mt-0.5 block text-[0.76rem] leading-snug text-ink-muted">
                  Ajoute les quêtes et le jardin à votre navigation.
                </span>
              </span>
              <span
                className={clsx(
                  'relative block h-6 w-11 shrink-0 rounded-full transition',
                  petitsDefis ? 'bg-mint' : 'bg-line-strong',
                )}
                aria-hidden
              >
                <span
                  className={clsx(
                    'absolute top-0.5 block size-5 rounded-full bg-surface shadow-soft transition-all',
                    petitsDefis ? 'left-[1.375rem]' : 'left-0.5',
                  )}
                />
              </span>
            </button>

            {/*
              Quand les petits défis sont activés, leurs deux écrans doivent
              être atteignables : la barre du bas ne tient que cinq onglets, et
              les cinq sont déjà pris par les destinations du cahier des
              charges. Ils vivent donc ici, au plus près de l'interrupteur qui
              les a ouverts.
            */}
            {petitsDefis && (
              <div className="mt-3 flex gap-2">
                <Link to="/quetes" className="flex-1">
                  <Button variant="outline" size="sm" full icon="ListChecks">
                    Mes quêtes
                  </Button>
                </Link>
                <Link to="/jardin" className="flex-1">
                  <Button variant="outline" size="sm" full icon="Flower2">
                    Mon jardin
                  </Button>
                </Link>
              </div>
            )}

            <div className="mt-5 rounded-2xl border border-line bg-surface-2 p-4">
              <p className="text-[0.85rem] font-semibold text-ink">Accessibilité</p>
              <p className="mt-1 text-[0.8rem] leading-snug text-ink-muted">
                Les animations se coupent automatiquement si votre système demande de réduire les mouvements. Les
                contrastes suivent le niveau AA du référentiel WCAG 2.2.
              </p>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title="Votre stratégie"
          hint="Elle guide vos défis et votre répartition"
          icon="Target"
          tone="indigo"
        />
        <div className="px-5 pb-5">
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            {Object.values(STRATEGIES).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setStrategy(item.id)
                  pushToast({ title: 'Stratégie mise à jour', detail: item.name, tone: 'mint', icon: 'Target' })
                }}
                className={clsx(
                  'rounded-2xl border p-4 text-left transition',
                  strategyId === item.id ? 'border-brand bg-brand-soft' : 'border-line bg-surface hover:bg-surface-2',
                )}
              >
                <p className={clsx('font-display text-[1.02rem]', strategyId === item.id ? 'text-brand-deep' : 'text-ink')}>
                  {item.name}
                </p>
                <p className="tabular mt-1 text-[0.75rem] text-ink-muted">
                  {item.rule.needs} / {item.rule.wants} / {item.rule.future}
                </p>
              </button>
            ))}
          </div>
          {strategy && (
            <p className="mt-4 rounded-2xl bg-surface-2 p-4 text-[0.85rem] leading-relaxed text-ink-soft">
              {strategy.rationale}
            </p>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Vos données"
          hint="Traitées en Europe, sous votre contrôle"
          icon="Shield"
          tone="orchid"
        />
        <div className="px-5 pb-5">
          <div className="grid gap-3 sm:grid-cols-2">
            {RIGHTS.map((right) => (
              <div key={right.title} className="rounded-2xl border border-line bg-surface-2 p-4">
                <span className="grid size-9 place-items-center rounded-xl bg-surface text-orchid">
                  <Icon name={right.icon} size={17} />
                </span>
                <p className="mt-2.5 text-[0.88rem] font-semibold text-ink">{right.title}</p>
                <p className="mt-1 text-[0.8rem] leading-snug text-ink-muted">{right.body}</p>
              </div>
            ))}
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-4">
            <p className="text-[0.85rem] font-semibold text-ink">Ce que Budgette ne fait pas</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-[0.82rem] leading-snug text-ink-soft">
              <li className="flex gap-2">
                <Icon name="X" size={14} className="mt-0.5 shrink-0 text-berry" />
                Aucune connexion à votre banque, aucun identifiant bancaire demandé ou stocké.
              </li>
              <li className="flex gap-2">
                <Icon name="X" size={14} className="mt-0.5 shrink-0 text-berry" />
                Aucune revente de données, aucun profilage publicitaire.
              </li>
              <li className="flex gap-2">
                <Icon name="X" size={14} className="mt-0.5 shrink-0 text-berry" />
                Aucun conseil en investissement : Budgette est un outil de suivi et de pédagogie budgétaire.
              </li>
            </ul>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button variant="outline" icon="ArrowDownFromLine">
              Exporter mes données
            </Button>
            <Button variant="ghost" icon="RotateCcw" onClick={resetDemo}>
              Réinitialiser la démonstration
            </Button>
            <Button variant="danger" icon="X">
              Supprimer mon compte
            </Button>
          </div>

          <p className="mt-4 text-[0.75rem] leading-relaxed text-ink-muted">
            Prototype : ces actions sont des maquettes. Elles seront réellement branchées lors de la phase Supabase,
            avec journalisation des demandes et délai de traitement d’un mois maximum, conformément au RGPD.
          </p>
        </div>
      </Card>
    </div>
  )
}

/** Une ligne de synthèse : un terme, sa valeur. */
function Ligne({ terme, definition }: { terme: string; definition: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3 py-2">
      <dt className="shrink-0 text-[0.8rem] text-ink-muted">{terme}</dt>
      <dd className="min-w-0 text-right text-[0.86rem] font-medium text-ink">{definition}</dd>
    </div>
  )
}

const PARTAGE_LABEL: Record<string, string> = {
  moitie: 'Moitié-moitié',
  prorata: 'Au prorata des revenus',
  montant_fixe: 'Montant fixe de chacun',
}

const STABILITE: Record<string, string> = {
  stable: 'plutôt stables',
  variable: 'variables selon les mois',
  mixte: 'une partie stable, une partie variable',
}

const RYTHME_LABEL: Record<string, string> = {
  quotidien: 'Tous les jours',
  hebdomadaire: 'Point hebdomadaire',
  mensuel: 'Chaque mois',
  ponctuel: 'Ponctuellement',
}

const PRESENTATION_LABEL: Record<string, string> = {
  essentiel: 'Essentiel',
  anticipation: 'Anticipation',
  detail: 'Détail',
}

/**
 * Estimation de l'impôt sur le revenu.
 *
 * Elle n'apparaît que si l'utilisateur l'a demandée et que l'application
 * dispose d'un revenu à estimer. Chaque mention répète ce qu'elle est — une
 * estimation indicative — parce qu'un chiffre affiché sans réserve finit
 * toujours par être pris pour un montant dû.
 */
function EstimationFiscale({ setup, revenuAnnuel }: { setup: Setup; revenuAnnuel: number }) {
  if (!setup.taxEstimate) {
    return (
      <div className="mt-4 flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface-2 p-3.5">
        <span className="min-w-0">
          <span className="block text-[0.86rem] font-semibold text-ink">
            Estimation de l’impôt sur le revenu
          </span>
          <span className="block text-[0.74rem] leading-snug text-ink-muted">
            Désactivée. Vous pouvez l’activer en modifiant votre profil.
          </span>
        </span>
        <Chip tone="indigo" icon="Info">
          Inactive
        </Chip>
      </div>
    )
  }

  if (revenuAnnuel <= 0) {
    return (
      <div className="mt-4 rounded-2xl border border-amber/30 bg-amber-soft p-3.5">
        <p className="text-[0.86rem] font-semibold text-ink">Estimation de l’impôt sur le revenu</p>
        <p className="mt-1 text-[0.78rem] leading-snug text-ink-soft">
          Saisissez vos revenus dans « Mon mois » : l’estimation s’appuie sur ce que vous déclarez,
          elle n’a rien à calculer pour l’instant.
        </p>
      </div>
    )
  }

  const estimation = estimerImpot({
    revenuAnnuel,
    couple: setup.scope === 'foyer',
    enfants: setup.childrenCount,
  })

  return (
    <div className="mt-4 rounded-2xl border border-line bg-surface-2 p-3.5">
      <p className="flex items-center justify-between gap-2">
        <span className="text-[0.86rem] font-semibold text-ink">Estimation de l’impôt sur le revenu</span>
        <Chip tone="mint" icon="Check">
          Activée
        </Chip>
      </p>

      <p className="tabular mt-2 font-display text-[1.9rem] leading-none text-brand-deep">
        {euro(estimation.impot)}
        <span className="ml-1.5 font-sans text-[0.8rem] font-normal text-ink-muted">par an</span>
      </p>

      <dl className="mt-3 flex flex-col divide-y divide-line">
        <Ligne terme="Revenu annuel retenu" definition={euro(revenuAnnuel)} />
        <Ligne
          terme="Après abattement de 10 %"
          definition={euro(estimation.revenuImposable)}
        />
        <Ligne terme="Parts fiscales" definition={String(estimation.parts).replace('.', ',')} />
        <Ligne terme="Taux moyen" definition={`${(estimation.tauxMoyen * 100).toFixed(1).replace('.', ',')} %`} />
        <Ligne terme="Tranche marginale" definition={`${estimation.tauxMarginal * 100} %`} />
        {estimation.plafonnementApplique > 0 && (
          <Ligne
            terme="Plafonnement du quotient familial"
            definition={`+ ${euro(estimation.plafonnementApplique)}`}
          />
        )}
      </dl>

      <p className="mt-3 text-[0.72rem] leading-snug text-ink-muted">
        Estimation indicative, sur le barème des revenus 2025. Elle applique le barème progressif et
        le quotient familial, rien d’autre : ni crédits et réductions d’impôt, ni décote, ni revenus
        fonciers, ni frais réels. Elle ne remplace pas le simulateur officiel des impôts.
      </p>
    </div>
  )
}
