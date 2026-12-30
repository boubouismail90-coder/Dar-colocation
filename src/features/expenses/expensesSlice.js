import { createSlice } from '@reduxjs/toolkit';

const initialState = { depenses: [] };

// Convertit un identifiant en chaîne propre pour comparer les IDs de façon fiable
const convertirIdentifiant = (id) => (id == null ? '' : String(id).trim());

// Arrondit un nombre à 2 décimales
const arrondir = (valeur) => Math.round(valeur * 100) / 100;

// Vérifie et nettoie une dépense avant de la stocker dans Redux.
// Retourne null si une information obligatoire est invalide.
function normaliserDepense(depense) {
  if (!depense || typeof depense !== 'object') return null;

  const id = convertirIdentifiant(depense.id);
  const titre = String(depense.titre ?? depense.description ?? '').trim();
  const montant = Number(depense.montant);
  const devise = String(depense.devise || 'MAD').trim().toUpperCase();
  const date = depense.date ?? depense.dateISO ?? new Date().toISOString();
  const dateEcheance = depense.dateEcheance ?? null;
  const payeurId = convertirIdentifiant(depense.payeurId);

  // null indique une ancienne dépense partagée avec tous les membres
  const participantsIds = Array.isArray(depense.participantsIds)
    ? [...new Set(depense.participantsIds.map(convertirIdentifiant).filter(Boolean))]
    : null;

  const estValide =
    (typeof depense.id === 'string' || typeof depense.id === 'number') &&
    Boolean(id) &&
    Boolean(titre) &&
    Number.isFinite(montant) &&
    montant > 0 &&
    ['MAD', 'EUR'].includes(devise) &&
    Boolean(payeurId) &&
    !Number.isNaN(new Date(date).getTime()) &&
    (!participantsIds || participantsIds.length > 0);

  if (!estValide) return null;

  // Nettoie la liste des articles optionnels
  const articles = Array.isArray(depense.articles)
    ? depense.articles
        .map((article, index) => {
          const nom = String(article?.nom ?? '').trim();
          const prix = Number(article?.prix);
          if (!nom || !Number.isFinite(prix) || prix <= 0) return null;
          return {
            id: convertirIdentifiant(article?.id) || `article-${index}`,
            nom,
            prix: arrondir(prix),
          };
        })
        .filter(Boolean)
    : [];

  // Calcule le montant équivalent en MAD (devise de référence du groupe)
  const montantArrondi = arrondir(montant);
  const montantMADBrut = Number(depense.montantMAD);
  let montantMAD = null;
  if (devise === 'MAD') {
    montantMAD = montantArrondi;
  } else if (Number.isFinite(montantMADBrut) && montantMADBrut > 0) {
    montantMAD = arrondir(montantMADBrut);
  }

  const tauxChange = Number(depense.tauxChange);
  const echeanceValide = dateEcheance && !Number.isNaN(new Date(dateEcheance).getTime());

  return {
    id,
    titre,
    montant: montantArrondi,
    devise,
    payeurId,
    payeurNom: String(depense.payeurNom || 'Colocataire').trim() || 'Colocataire',
    participantsIds,
    date: new Date(date).toISOString(),
    dateEcheance: echeanceValide ? new Date(dateEcheance).toISOString() : null,
    rappelNotificationId: depense.rappelNotificationId
      ? String(depense.rappelNotificationId)
      : null,
    categorie: String(depense.categorie || 'Autre').trim() || 'Autre',
    description: String(depense.description || '').trim(),
    articles,
    montantMAD,
    tauxChange: Number.isFinite(tauxChange) && tauxChange > 0 ? tauxChange : null,
    tauxSource: depense.tauxSource ? String(depense.tauxSource) : null,
    tauxDate: depense.tauxDate ? String(depense.tauxDate) : null,
    tauxEstime: Boolean(depense.tauxEstime),
  };
}

// Extrait un tableau de dépenses quel que soit le format sauvegardé
function normaliserListeDepenses(payload) {
  let liste = [];
  if (Array.isArray(payload)) liste = payload;
  else if (Array.isArray(payload?.depenses)) liste = payload.depenses;
  else if (Array.isArray(payload?.expenses)) liste = payload.expenses;

  const identifiantsVus = new Set();
  return liste.map(normaliserDepense).filter((depense) => {
    if (!depense || identifiantsVus.has(depense.id)) return false;
    identifiantsVus.add(depense.id);
    return true;
  });
}

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    // Ajoute une nouvelle dépense en haut de l'historique (si non dupliquée)
    ajouterDepense: (state, action) => {
      const normalisee = normaliserDepense(action.payload);
      if (!normalisee || !normalisee.participantsIds?.length) return;
      const dejaPresente = state.depenses.some((d) => String(d.id) === normalisee.id);
      if (!dejaPresente) {
        state.depenses.unshift(normalisee);
      }
    },

    // Met à jour une dépense existante (ou l'ajoute si elle n'existe pas encore)
    modifierDepense: (state, action) => {
      const normalisee = normaliserDepense(action.payload);
      if (!normalisee) return;
      const index = state.depenses.findIndex((d) => String(d.id) === normalisee.id);
      if (index >= 0) {
        state.depenses[index] = normalisee;
      } else {
        state.depenses.unshift(normalisee);
      }
    },

    // Supprime une dépense à partir de son identifiant
    supprimerDepense: (state, action) => {
      const id = convertirIdentifiant(action.payload);
      state.depenses = state.depenses.filter((d) => String(d.id) !== id);
    },

    // Restaure les dépenses chargées depuis SQLite au démarrage ou changement de compte
    hydraterExpenses: (state, action) => {
      state.depenses = normaliserListeDepenses(action.payload);
    },
  },
});

export const { ajouterDepense, modifierDepense, supprimerDepense, hydraterExpenses } =
  expensesSlice.actions;

// Alias conservé pour compatibilité
export const hydraterDepenses = hydraterExpenses;

export default expensesSlice.reducer;
