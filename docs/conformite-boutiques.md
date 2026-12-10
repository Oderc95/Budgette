# Publier Budgette sur Google Play et l'App Store

Ce qu'exigent les deux boutiques, ce que l'application fait déjà, ce qui
reste à faire. La liste suit les motifs de refus les plus fréquents, pas
l'ordre des formulaires.

## Fait

| Exigence | Google Play | App Store | Où |
| --- | --- | --- | --- |
| Politique de confidentialité lisible dans l'app | Oui | Oui | Profil → Politique de confidentialité, texte intégral hors connexion |
| Conditions générales | Recommandé | Oui (EULA) | Profil → Conditions générales |
| Consentement avant toute donnée personnelle | Oui | Oui | Écran « Avant de commencer », avant le questionnaire |
| Cases de consentement non pré-cochées | Oui | Oui | `src/screens/Consentement.tsx` |
| Suppression du compte **dans** l'application | Obligatoire depuis 2024 | Obligatoire (5.1.1 viii) | Profil → Supprimer mon compte, effacement immédiat |
| Export des données | Oui (portabilité) | Oui | Profil → Exporter mes données, fichier JSON |
| Pas de collecte d'identifiants bancaires | — | — | L'app n'en demande aucun |
| Fonctionnement hors ligne | — | — | Aucun appel réseau |
| Âge minimum annoncé | Oui | Oui | CGU, article 5 : 16 ans |

## À faire avant le dépôt

- [ ] **Déclaration de sécurité des données** (Play Console) et **Nutrition
      Label** (App Store Connect) : déclarer photo, identité déclarée et
      situation familiale, toutes « non transmises à un tiers »
- [ ] Politique de confidentialité **aussi** hébergée à une URL publique :
      les deux boutiques exigent un lien, en plus du texte dans l'app
- [ ] Compte de démonstration fourni aux relecteurs Apple, ou mention que
      l'app s'ouvre sans compte
- [ ] Captures d'écran et description dans chaque langue publiée
- [ ] Classification de contenu (questionnaire IARC pour Play)
- [ ] Icône adaptative Android et icônes iOS à toutes les tailles
- [ ] Signature de l'APK/AAB avec une clé de production (aujourd'hui : clé de
      débogage)
- [ ] Mention explicite que l'estimation d'impôt est indicative, dans la
      fiche boutique comme dans l'app (déjà dans les CGU, article 2)

## Points de vigilance

**Catégorie « Finance ».** Apple examine plus sévèrement cette catégorie.
Budgette n'étant ni un service de paiement ni un conseiller en
investissement, il n'entre pas dans les règles 3.1.1 ni 5.2.1 — mais la
fiche doit le dire clairement pour éviter un refus par malentendu.

**Données de mineurs.** L'âge des enfants est saisi par l'adulte, pour le
seul calcul des parts fiscales. Aucun compte n'est créé pour un mineur et
aucune donnée ne lui est associée : l'app ne relève donc ni de la section
« Kids » d'Apple, ni de la politique « Familles » de Google. Si cela devait
changer, les deux régimes imposeraient un consentement parental vérifiable.

**Synchronisation à venir.** Le jour où les données partent vers un serveur,
les deux déclarations de collecte doivent être mises à jour *avant* la mise
en ligne de la version concernée. Une déclaration périmée est un motif de
retrait, pas seulement de refus.
