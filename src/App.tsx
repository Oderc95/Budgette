import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { useApp } from './store/useApp'
import { SignIn } from './screens/SignIn'
import { Setup6 } from './screens/Setup6'
import { Consentement } from './screens/Consentement'
import { PremiereSaisie } from './screens/PremiereSaisie'
import { Dashboard } from './screens/Dashboard'
import { MonthEntry } from './screens/MonthEntry'
import { Year } from './screens/Year'
import { Goals } from './screens/Goals'
import { Projects } from './screens/Projects'
import { Garden } from './screens/Garden'
import { ProfileScreen } from './screens/ProfileScreen'
import { Admin } from './screens/Admin'
import { sectionsOuvertes } from './domain/progression'

export function App() {
  const authenticated = useApp((s) => s.authenticated)
  const onboarded = useApp((s) => s.onboarded)
  const role = useApp((s) => s.profile.role)

  /*
   * Les sections encore fermées sont renvoyées vers l'accueil. Masquer l'onglet
   * ne suffirait pas : l'application est routée par ancre, et une adresse
   * gardée en favori ouvrirait un écran vide de sens.
   */
  const budgets = useApp((s) => s.budgets)
  const goals = useApp((s) => s.goals)
  const profile = useApp((s) => s.profile)
  const activeMonth = useApp((s) => s.activeMonth)
  const petitsDefis = useApp((s) => s.petitsDefis)
  const pockets = useApp((s) => s.pockets)
  const ouvertes = sectionsOuvertes({ budgets, goals, profile, activeMonth, petitsDefis, pockets })

  if (!authenticated) return <SignIn />
  /*
   * Les conditions passent avant le questionnaire : celui-ci demande l'âge,
   * le foyer et les enfants, et on ne demande pas de données personnelles
   * avant d'avoir dit ce qu'on en fait.
   */
  if (!profile.consents.termsAcceptedAt || !profile.consents.privacyAcceptedAt) return <Consentement />
  if (!onboarded) return <Setup6 />
  /*
   * Première saisie obligatoire : sans un revenu et une charge, « Mon mois »
   * n'a rien à montrer. On ne laisse donc pas entrer avant.
   *
   * La seconde condition protège les comptes antérieurs à cette étape : un
   * budget déjà rempli valait saisie, inutile de la redemander.
   */
  if (!profile.setup?.premiereSaisie && budgets.every((budget) => budget.lines.length === 0))
    return <PremiereSaisie />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="mois" element={<MonthEntry />} />
        <Route path="annee" element={ouvertes.has('annee') ? <Year /> : <Navigate to="/" replace />} />
        {/* Les quêtes vivent dans le profil : l'ancienne adresse y conduit. */}
        <Route path="quetes" element={<Navigate to="/profil" replace />} />
        <Route path="projets" element={<Projects />} />
        {/* « Objectifs » reste atteignable : c'est l'écran de stratégie, que
            Projets ne remplace pas. Il n'est simplement plus un onglet. */}
        <Route path="objectifs" element={<Goals />} />
        <Route path="jardin" element={ouvertes.has('jardin') ? <Garden /> : <Navigate to="/" replace />} />
        <Route path="profil" element={<ProfileScreen />} />
        <Route path="admin" element={role === 'admin' ? <Admin /> : <Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
