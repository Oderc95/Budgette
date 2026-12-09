import type { Category, Family, Flow, Tone } from './types'

/**
 * Les six postes du mois : libellé, sous-titre et teinte.
 *
 * Les libellés sont ceux du cahier des charges, au mot près — ce sont eux que
 * l'utilisateur lit dans « Mon mois », et ils doivent correspondre aux
 * maquettes.
 */
export const FLOW_META: Record<
  Flow,
  { label: string; short: string; hint: string; tone: Tone; icon: string }
> = {
  income: {
    label: 'Revenus',
    short: 'Revenus',
    hint: 'Salaire · Revenus complémentaires',
    tone: 'mint',
    icon: 'TrendingUp',
  },
  charge: {
    label: 'Charges et échéances',
    short: 'Charges',
    hint: 'Logement · Énergie · Assurances',
    tone: 'indigo',
    icon: 'CalendarDays',
  },
  envelope: {
    label: 'Enveloppes de dépenses',
    short: 'Enveloppes',
    hint: 'Alimentation · Transport · Loisirs',
    tone: 'orchid',
    icon: 'Wallet',
  },
  debt: {
    label: 'Remboursements de dettes',
    short: 'Dettes',
    hint: 'Mensualités prévues',
    tone: 'berry',
    icon: 'FileText',
  },
  provision: {
    label: 'Provisions',
    short: 'Provisions',
    hint: 'Dépenses à venir',
    tone: 'amber',
    icon: 'PackageOpen',
  },
  saving: {
    label: 'Épargne',
    short: 'Épargne',
    hint: 'Réserve de sécurité · Projets',
    tone: 'mint',
    icon: 'PiggyBank',
  },
}

/** Ordre d'affichage, celui des maquettes. */
export const FLOW_ORDER: Flow[] = ['income', 'charge', 'envelope', 'debt', 'provision', 'saving']

/**
 * Familles de catégories.
 *
 * Elles reprennent la planche remise avec le cahier des charges. Trois
 * arbitrages ont été faits au passage, et méritent d'être lus avant de les
 * défaire :
 *
 * 1. **Aucun poste n'apparaît deux fois.** La planche fait figurer
 *    « Assurance habitation » dans Logement *et* dans Assurances,
 *    « Assurance auto » dans Transport *et* dans Assurances,
 *    « Garde d'enfants » dans Éducation *et* dans Enfants, et répète
 *    « Prêt auto », « Hypothèque », « Vêtements enfants » et
 *    « Réparations maison ». Chacun est rangé une seule fois, dans la famille
 *    la plus spécifique. Deux entrées pour la même dépense, c'est la double
 *    saisie assurée.
 * 2. **Deux postes ont été adaptés.** « Déneigement » disparaît — l'entretien
 *    extérieur le couvre — et « Licence et permis » devient « Identification
 *    et papiers » : la planche est d'origine canadienne.
 * 3. **Dette et Épargne ne sont pas des familles de dépense** mais deux des
 *    six postes du mois. Elles figurent ici pour que leurs lignes aient une
 *    famille, jamais comme choix de catégorie de dépense.
 */
export const FAMILY_META: Record<Family, { label: string; icon: string; tone: Tone }> = {
  revenus: { label: 'Revenus', icon: 'TrendingUp', tone: 'mint' },
  logement: { label: 'Logement', icon: 'House', tone: 'indigo' },
  services: { label: 'Services essentiels', icon: 'Zap', tone: 'indigo' },
  alimentation: { label: 'Alimentation', icon: 'Utensils', tone: 'orchid' },
  animaux: { label: 'Animaux', icon: 'Bird', tone: 'orchid' },
  menage: { label: 'Courses ménagères', icon: 'ShoppingBasket', tone: 'orchid' },
  vetements: { label: 'Vêtements', icon: 'ShoppingBag', tone: 'orchid' },
  sante: { label: 'Santé', icon: 'HeartPulse', tone: 'berry' },
  assurances: { label: 'Assurances', icon: 'ShieldCheck', tone: 'indigo' },
  voyages: { label: 'Voyages', icon: 'Plane', tone: 'orchid' },
  loisirs: { label: 'Loisirs et divertissements', icon: 'Ticket', tone: 'orchid' },
  cadeaux: { label: 'Cadeaux et dons', icon: 'Gift', tone: 'orchid' },
  education: { label: 'Éducation', icon: 'GraduationCap', tone: 'indigo' },
  enfants: { label: 'Enfants', icon: 'Baby', tone: 'indigo' },
  transport: { label: 'Transport', icon: 'Car', tone: 'indigo' },
  dettes: { label: 'Dette', icon: 'CreditCard', tone: 'berry' },
  epargne: { label: 'Épargne', icon: 'PiggyBank', tone: 'mint' },
  divers: { label: 'Dépenses diverses', icon: 'PackageOpen', tone: 'orchid' },
  prevoyance: { label: 'Prévoyance', icon: 'Scale', tone: 'indigo' },
}

export const FAMILY_ORDER: Family[] = [
  'revenus', 'logement', 'services', 'alimentation', 'menage', 'transport',
  'sante', 'assurances', 'vetements', 'enfants', 'education', 'animaux',
  'loisirs', 'voyages', 'cadeaux', 'divers', 'prevoyance', 'dettes', 'epargne',
]

/**
 * Catalogue par défaut.
 *
 * Chaque poste porte deux rattachements qu'il ne faut pas confondre : sa
 * **famille**, qui sert à le trouver, et son **flux**, qui dit dans lequel des
 * six postes du mois son montant tombe. Une même famille peut donc nourrir
 * plusieurs postes — le loyer est une charge, son entretien une enveloppe, sa
 * taxe foncière une provision.
 */
export const CATEGORIES: Category[] = [
  /* ------------------------------- Revenus ------------------------------- */
  { id: 'inc_carryover', label: 'Report du mois précédent', flow: 'income', family: 'revenus', icon: 'Undo2', hint: 'Reste de fin de mois, reporté à la clôture' },
  { id: 'inc_salary', label: 'Salaire', aliases: ['paie', 'paye', 'virement employeur', 'traitement'], flow: 'income', family: 'revenus', icon: 'Wallet', recurring: true },
  { id: 'inc_freelance', label: 'Activité indépendante', aliases: ['facture', 'honoraires', 'mission', 'auto-entrepreneur'], flow: 'income', family: 'revenus', icon: 'Terminal', hint: 'Missions, honoraires, revenus variables' },
  { id: 'inc_unemployment', label: 'France Travail', aliases: ['chômage', 'pôle emploi', 'are', 'allocation chômage'], flow: 'income', family: 'revenus', icon: 'FileText' },
  { id: 'inc_pension', label: 'Pension ou retraite', aliases: ['retraite', 'pension'], flow: 'income', family: 'revenus', icon: 'Palmtree' },
  { id: 'inc_family', label: 'Allocations familiales', aliases: ['caf', 'allocation', 'aide'], flow: 'income', family: 'revenus', icon: 'Baby' },
  { id: 'inc_apl', label: 'APL', aliases: ['aide au logement', 'caf', 'allocation logement'], flow: 'income', family: 'revenus', icon: 'HousePlus' },
  { id: 'inc_activity_bonus', label: "Prime d'activité", aliases: ['prime', 'caf'], flow: 'income', family: 'revenus', icon: 'Gift' },
  { id: 'inc_rental', label: 'Revenus locatifs', aliases: ['loyer reçu', 'location'], flow: 'income', family: 'revenus', icon: 'Building2' },
  { id: 'inc_refunds', label: 'Remboursements reçus', aliases: ['mutuelle', 'sécu', 'remboursement', 'ameli'], flow: 'income', family: 'revenus', icon: 'Undo2' },
  { id: 'inc_savings_out', label: "Sortie d'épargne", flow: 'income', family: 'revenus', icon: 'ArrowDownFromLine', hint: "À n'utiliser que si vous puisez dans votre épargne" },
  { id: 'inc_other', label: 'Autres revenus', aliases: ['cadeau', 'vente', 'divers'], flow: 'income', family: 'revenus', icon: 'Plus' },

  /* ------------------------------- Logement ------------------------------ */
  { id: 'fix_housing', label: 'Loyer ou prêt immobilier', aliases: ['loyer', 'crédit', 'hypothèque', 'mensualité'], flow: 'charge', family: 'logement', icon: 'House', recurring: true },
  { id: 'fix_charges', label: 'Charges de copropriété', flow: 'charge', family: 'logement', icon: 'Building', recurring: true },
  { id: 'fix_insurance_home', label: 'Assurance habitation', flow: 'charge', family: 'logement', icon: 'ShieldCheck', recurring: true },
  { id: 'fix_security', label: 'Sécurité du domicile', flow: 'charge', family: 'logement', icon: 'Shield', recurring: true, hint: 'Alarme, télésurveillance' },
  { id: 'prv_property_tax', label: 'Taxe foncière', flow: 'provision', family: 'logement', icon: 'Landmark', hint: 'Annuelle : à provisionner chaque mois' },
  { id: 'env_home_repair', label: 'Entretien et réparations', flow: 'envelope', family: 'logement', icon: 'Hammer' },
  { id: 'env_garden', label: 'Jardin et entretien extérieur', flow: 'envelope', family: 'logement', icon: 'Flower2' },

  /* -------------------------- Services essentiels ------------------------ */
  { id: 'fix_energy', label: 'Électricité', aliases: ['edf', 'énergie', 'courant'], flow: 'charge', family: 'services', icon: 'Zap', recurring: true },
  { id: 'fix_gas', label: 'Gaz naturel ou propane', flow: 'charge', family: 'services', icon: 'Flame', recurring: true },
  { id: 'fix_water', label: 'Eau', flow: 'charge', family: 'services', icon: 'Droplets', recurring: true },
  { id: 'fix_internet', label: 'Internet', flow: 'charge', family: 'services', icon: 'Wifi', recurring: true },
  { id: 'fix_landline', label: 'Téléphone fixe', flow: 'charge', family: 'services', icon: 'Smartphone', recurring: true },
  { id: 'fix_phone', label: 'Téléphone mobile', aliases: ['forfait', 'portable', 'mobile'], flow: 'charge', family: 'services', icon: 'Smartphone', recurring: true },
  { id: 'fix_tv', label: 'Câble ou satellite', flow: 'charge', family: 'services', icon: 'Monitor', recurring: true },
  { id: 'fix_waste', label: 'Collecte des déchets', flow: 'charge', family: 'services', icon: 'PackageOpen', recurring: true },

  /* ----------------------------- Alimentation ---------------------------- */
  { id: 'fix_groceries', label: 'Épicerie', aliases: ['courses', 'supermarché', 'alimentation', 'nourriture'], flow: 'envelope', family: 'alimentation', icon: 'ShoppingBasket', recurring: true },
  { id: 'dis_restaurant', label: 'Restaurants', aliases: ['resto', 'déjeuner', 'dîner'], flow: 'envelope', family: 'alimentation', icon: 'Utensils' },
  { id: 'dis_delivery', label: 'Plats à emporter', aliases: ['livraison', 'uber eats', 'deliveroo', 'take away'], flow: 'envelope', family: 'alimentation', icon: 'Bike', hint: 'Livraison, vente à emporter' },
  { id: 'fix_canteen', label: 'Déjeuners au travail ou à l’école', flow: 'envelope', family: 'alimentation', icon: 'Utensils' },
  { id: 'env_coffee', label: 'Café et collations', aliases: ['café', 'boulangerie', 'snack'], flow: 'envelope', family: 'alimentation', icon: 'CupSoda' },

  /* ------------------------- Courses ménagères --------------------------- */
  { id: 'env_cleaning', label: 'Produits d’entretien', flow: 'envelope', family: 'menage', icon: 'Droplets' },
  { id: 'env_hygiene', label: 'Hygiène et soins', flow: 'envelope', family: 'menage', icon: 'HeartPulse' },
  { id: 'env_paper', label: 'Papier et mouchoirs', flow: 'envelope', family: 'menage', icon: 'FileText' },
  { id: 'env_laundry', label: 'Lessive', flow: 'envelope', family: 'menage', icon: 'Droplets' },
  { id: 'env_small_appliance', label: 'Petits électroménagers', flow: 'envelope', family: 'menage', icon: 'PackageOpen' },
  { id: 'env_bulbs', label: 'Ampoules et piles', flow: 'envelope', family: 'menage', icon: 'Lightbulb' },
  { id: 'env_bags', label: 'Sacs poubelle', flow: 'envelope', family: 'menage', icon: 'PackageOpen' },

  /* ------------------------------ Transport ------------------------------ */
  { id: 'dis_fuel', label: 'Essence', aliases: ['carburant', 'gasoil', 'diesel', 'plein'], flow: 'envelope', family: 'transport', icon: 'Car' },
  { id: 'fix_insurance_car', label: 'Assurance auto', flow: 'charge', family: 'transport', icon: 'ShieldCheck', recurring: true },
  { id: 'prv_car_service', label: 'Entretien et réparations du véhicule', flow: 'provision', family: 'transport', icon: 'Hammer', hint: 'Révision, pneus, contrôle technique' },
  { id: 'env_tolls', label: 'Péages et stationnement', aliases: ['parking', 'autoroute', 'horodateur'], flow: 'envelope', family: 'transport', icon: 'Ticket' },
  { id: 'fix_transport', label: 'Transports en commun', aliases: ['bus', 'métro', 'tram', 'train', 'abonnement transport'], flow: 'charge', family: 'transport', icon: 'TramFront', recurring: true },
  { id: 'env_car_rental', label: 'Location de voiture', flow: 'envelope', family: 'transport', icon: 'Car' },

  /* -------------------------------- Santé -------------------------------- */
  { id: 'fix_insurance_health', label: 'Assurance santé', flow: 'charge', family: 'sante', icon: 'HeartPulse', recurring: true, hint: 'Mutuelle' },
  { id: 'env_doctor', label: 'Consultations', aliases: ['médecin', 'docteur', 'rendez-vous'], flow: 'envelope', family: 'sante', icon: 'HeartPulse' },
  { id: 'env_pharmacy', label: 'Médicaments', aliases: ['pharmacie', 'ordonnance'], flow: 'envelope', family: 'sante', icon: 'Plus' },
  { id: 'env_optical', label: 'Lunettes et lentilles', flow: 'envelope', family: 'sante', icon: 'Eye' },
  { id: 'env_dental', label: 'Soins dentaires', flow: 'envelope', family: 'sante', icon: 'Sparkle' },
  { id: 'env_supplements', label: 'Compléments', flow: 'envelope', family: 'sante', icon: 'Leaf' },

  /* ------------------------------ Assurances ----------------------------- */
  { id: 'fix_insurance_life', label: 'Assurance vie', flow: 'charge', family: 'assurances', icon: 'Shield', recurring: true },
  { id: 'fix_insurance_disability', label: 'Assurance invalidité', flow: 'charge', family: 'assurances', icon: 'Shield', recurring: true },
  { id: 'fix_insurance_liability', label: 'Responsabilité civile', flow: 'charge', family: 'assurances', icon: 'Shield', recurring: true },

  /* ------------------------------ Vêtements ------------------------------ */
  { id: 'dis_shopping', label: 'Vêtements adultes', aliases: ['habits', 'fringues', 'shopping'], flow: 'envelope', family: 'vetements', icon: 'ShoppingBag' },
  { id: 'env_kids_clothes', label: 'Vêtements enfants', flow: 'envelope', family: 'vetements', icon: 'ShoppingBag' },
  { id: 'env_shoes', label: 'Chaussures', flow: 'envelope', family: 'vetements', icon: 'Footprints' },
  { id: 'env_accessories', label: 'Accessoires', flow: 'envelope', family: 'vetements', icon: 'Gem' },
  { id: 'env_drycleaning', label: 'Nettoyage à sec', flow: 'envelope', family: 'vetements', icon: 'Droplets' },
  { id: 'env_alterations', label: 'Retouches', flow: 'envelope', family: 'vetements', icon: 'Scissors' },

  /* ------------------------------- Enfants ------------------------------- */
  { id: 'fix_childcare', label: 'Garde d’enfants', flow: 'charge', family: 'enfants', icon: 'Baby', recurring: true },
  { id: 'env_diapers', label: 'Couches et soins', flow: 'envelope', family: 'enfants', icon: 'Baby' },
  { id: 'env_toys', label: 'Jouets', flow: 'envelope', family: 'enfants', icon: 'Gift' },
  { id: 'fix_kids_activities', label: 'Activités des enfants', flow: 'charge', family: 'enfants', icon: 'Bike', recurring: true },
  { id: 'sav_education', label: 'Épargne études', flow: 'saving', family: 'enfants', icon: 'GraduationCap' },

  /* ------------------------------ Éducation ------------------------------ */
  { id: 'fix_tuition', label: 'Frais de scolarité', flow: 'charge', family: 'education', icon: 'GraduationCap', recurring: true },
  { id: 'prv_school_supplies', label: 'Fournitures scolaires', flow: 'provision', family: 'education', icon: 'PenLine', hint: 'La rentrée se provisionne' },
  { id: 'env_tutoring', label: 'Cours particuliers', flow: 'envelope', family: 'education', icon: 'GraduationCap' },

  /* ------------------------------- Animaux ------------------------------- */
  { id: 'env_pet_food', label: 'Nourriture et friandises', aliases: ['croquettes', 'animal', 'chien', 'chat'], flow: 'envelope', family: 'animaux', icon: 'Bird' },
  { id: 'env_vet', label: 'Soins vétérinaires', aliases: ['véto', 'vétérinaire'], flow: 'envelope', family: 'animaux', icon: 'HeartPulse' },
  { id: 'env_grooming', label: 'Toilettage', flow: 'envelope', family: 'animaux', icon: 'Scissors' },
  { id: 'env_pet_toys', label: 'Jouets pour animaux', flow: 'envelope', family: 'animaux', icon: 'Gift' },
  { id: 'env_pet_papers', label: 'Identification et papiers', flow: 'envelope', family: 'animaux', icon: 'FileText', hint: 'Puce, vaccins, documents' },
  { id: 'fix_insurance_pet', label: 'Assurance animaux', flow: 'charge', family: 'animaux', icon: 'ShieldCheck', recurring: true },

  /* ------------------- Loisirs et divertissements ------------------------ */
  { id: 'env_cinema', label: 'Sorties au cinéma', aliases: ['ciné', 'film', 'sortie'], flow: 'envelope', family: 'loisirs', icon: 'Ticket' },
  { id: 'dis_subscriptions', label: 'Abonnements', flow: 'charge', family: 'loisirs', icon: 'Repeat', recurring: true, hint: 'Prélevés chaque mois' },
  { id: 'fix_streaming', label: 'Streaming', aliases: ['netflix', 'spotify', 'abonnement vidéo'], flow: 'charge', family: 'loisirs', icon: 'Monitor', recurring: true },
  { id: 'env_games', label: 'Jeux vidéo', flow: 'envelope', family: 'loisirs', icon: 'Zap' },
  { id: 'env_reading', label: 'Livres et presse', flow: 'envelope', family: 'loisirs', icon: 'BookCheck', aliases: ['livre', 'journal', 'magazine', 'bd', 'manuel scolaire'] },
  { id: 'env_concerts', label: 'Concerts et spectacles', flow: 'envelope', family: 'loisirs', icon: 'Ticket' },
  { id: 'env_crafts', label: 'Loisirs créatifs', flow: 'envelope', family: 'loisirs', icon: 'Scissors' },
  { id: 'fix_sport', label: 'Sports et activités', flow: 'charge', family: 'loisirs', icon: 'Bike', recurring: true },

  /* ------------------------------- Voyages ------------------------------- */
  { id: 'env_trip_transport', label: 'Transport du voyage', flow: 'envelope', family: 'voyages', icon: 'Plane' },
  { id: 'env_lodging', label: 'Hébergement', flow: 'envelope', family: 'voyages', icon: 'Luggage' },
  { id: 'env_trip_food', label: 'Nourriture en voyage', flow: 'envelope', family: 'voyages', icon: 'Utensils' },
  { id: 'env_trip_activities', label: 'Activités du voyage', flow: 'envelope', family: 'voyages', icon: 'Mountain' },
  { id: 'env_souvenirs', label: 'Souvenirs', flow: 'envelope', family: 'voyages', icon: 'Gift' },
  { id: 'fix_insurance_travel', label: 'Assurance voyage', flow: 'charge', family: 'voyages', icon: 'ShieldCheck' },

  /* --------------------------- Cadeaux et dons --------------------------- */
  { id: 'env_birthdays', label: 'Anniversaires', flow: 'envelope', family: 'cadeaux', icon: 'Gift' },
  { id: 'env_celebrations', label: 'Fêtes', flow: 'envelope', family: 'cadeaux', icon: 'Sparkles' },
  { id: 'prv_christmas', label: 'Noël', flow: 'provision', family: 'cadeaux', icon: 'Snowflake', hint: 'Une date connue : elle se provisionne' },
  { id: 'env_weddings', label: 'Mariages', flow: 'envelope', family: 'cadeaux', icon: 'Gem' },
  { id: 'env_charity', label: 'Dons caritatifs', flow: 'envelope', family: 'cadeaux', icon: 'Flower2' },
  { id: 'env_tips', label: 'Pourboires', flow: 'envelope', family: 'cadeaux', icon: 'Coins' },

  /* -------------------------- Dépenses diverses -------------------------- */
  { id: 'env_furniture', label: 'Meubles et déco', flow: 'envelope', family: 'divers', icon: 'House' },
  { id: 'env_appliances', label: 'Électroménagers', flow: 'envelope', family: 'divers', icon: 'PackageOpen' },
  { id: 'env_personal_care', label: 'Soins personnels', flow: 'envelope', family: 'divers', icon: 'Sparkle' },
  { id: 'env_hair', label: 'Coiffure', aliases: ['coiffeur', 'salon'], flow: 'envelope', family: 'divers', icon: 'Scissors' },
  { id: 'fix_bank_fees', label: 'Frais bancaires', flow: 'charge', family: 'divers', icon: 'Landmark', recurring: true, hint: 'Cotisation carte, commissions, agios' },
  { id: 'fix_tools', label: 'Abonnements professionnels', flow: 'charge', family: 'divers', icon: 'Terminal', hint: 'Hébergement, outils, licences' },
  { id: 'dis_cash', label: 'Retraits d’espèces', aliases: ['retrait', 'distributeur', 'liquide', 'cash'], flow: 'envelope', family: 'divers', icon: 'Banknote' },
  { id: 'dis_other', label: 'Divers et imprévus', flow: 'envelope', family: 'divers', icon: 'Plus' },
  { id: 'fix_other', label: 'Autres charges', flow: 'charge', family: 'divers', icon: 'Plus' },

  /* ------------------------------ Prévoyance ----------------------------- */
  { id: 'prv_will', label: 'Testament et succession', flow: 'provision', family: 'prevoyance', icon: 'FileText' },
  { id: 'prv_funeral', label: 'Frais funéraires', flow: 'provision', family: 'prevoyance', icon: 'Flower2' },
  { id: 'env_advice', label: 'Conseils financiers', flow: 'envelope', family: 'prevoyance', icon: 'Scale' },
  { id: 'env_mental_health', label: 'Santé mentale', flow: 'envelope', family: 'prevoyance', icon: 'HeartPulse' },
  { id: 'env_self', label: 'Développement personnel', flow: 'envelope', family: 'prevoyance', icon: 'Telescope' },

  /* -------------------------------- Dettes ------------------------------- */
  { id: 'debt_credit_card', label: 'Carte de crédit', flow: 'debt', family: 'dettes', icon: 'CreditCard' },
  { id: 'debt_student', label: 'Prêt étudiant', flow: 'debt', family: 'dettes', icon: 'GraduationCap' },
  { id: 'debt_consumer', label: 'Prêt personnel', flow: 'debt', family: 'dettes', icon: 'CreditCard' },
  { id: 'debt_car', label: 'Prêt auto', flow: 'debt', family: 'dettes', icon: 'Car' },
  { id: 'debt_loan', label: 'Emprunt bancaire', flow: 'debt', family: 'dettes', icon: 'Landmark', recurring: true },
  { id: 'debt_overdraft', label: 'Découvert à rembourser', flow: 'debt', family: 'dettes', icon: 'TrendingDown', hint: 'Le poste à éteindre en priorité' },
  { id: 'debt_installments', label: 'Paiement en plusieurs fois', flow: 'debt', family: 'dettes', icon: 'Split' },
  { id: 'debt_family', label: 'Dette envers un proche', flow: 'debt', family: 'dettes', icon: 'Users' },

  /* ------------------------------- Épargne ------------------------------- */
  // « Fonds d'urgence » et « épargne de précaution » sont deux noms du même
  // matelas. Un seul poste, avec l'autre nom en synonyme de recherche.
  { id: 'sav_emergency', label: 'Fonds d’urgence', flow: 'saving', family: 'epargne', icon: 'Umbrella', aliases: ['précaution', 'matelas', 'réserve de sécurité', 'imprévu'] },
  { id: 'sav_retirement', label: 'Épargne retraite', flow: 'saving', family: 'epargne', icon: 'Palmtree' },
  { id: 'sav_kids', label: 'Épargne pour enfants', flow: 'saving', family: 'epargne', icon: 'Baby' },
  { id: 'sav_travel', label: 'Épargne vacances', flow: 'saving', family: 'epargne', icon: 'Plane' },
  { id: 'sav_home', label: 'Épargne logement', flow: 'saving', family: 'epargne', icon: 'HousePlus' },
  { id: 'sav_invest', label: 'Investissements', flow: 'saving', family: 'epargne', icon: 'TrendingUp' },
  { id: 'sav_project', label: 'Épargne projet', flow: 'saving', family: 'epargne', icon: 'Target' },
]

export const CATEGORY_BY_ID: Record<string, Category> = Object.fromEntries(
  CATEGORIES.map((c) => [c.id, c]),
)

export function categoriesOf(flow: Flow): Category[] {
  return CATEGORIES.filter((c) => c.flow === flow)
}

/** Catégories d'une famille, dans l'ordre du catalogue. */
export function categoriesOfFamily(family: Family): Category[] {
  return CATEGORIES.filter((c) => c.family === family)
}

/** Familles représentées dans un poste du mois, dans l'ordre d'affichage. */
export function familiesOf(flow: Flow): Family[] {
  const presentes = new Set(CATEGORIES.filter((c) => c.flow === flow).map((c) => c.family))
  return FAMILY_ORDER.filter((f) => presentes.has(f))
}
