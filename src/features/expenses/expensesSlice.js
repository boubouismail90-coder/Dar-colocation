import { createSlice } from '@reduxjs/toolkit';

const initialState = { depenses: [] };

const convertirIdentifiant = (id) => (id == null ? '' : String(id).trim());

function normaliserDepense(depense) {
  if (!depense || typeof depense !== 'object') return null;

  const titre = String(depense.titre ?? depense.description ?? '').trim();
  const montant = Number(depense.montant);
  const devise = String(depense.devise || 'MAD').trim().toUpperCase();
  const date = depense.date ?? depense.dateISO ?? new Date().toISOString();
  const dateEcheance = depense.dateEcheance ?? null;
  const payeurId = convertirIdentifiant(depense.payeurId);
  const id = convertirIdentifiant(depense.id);
  const participantsIds = Array.isArray(depense.participantsIds)
    ? [...new Set(depense.participantsIds.map(convertirIdentifiant).filter(Boolean))]
    : null;

  if (
    (typeof depense.id !== 'string' && typeof depense.id !== 'number') ||
    !id ||
    !titre ||
    !Number.isFinite(montant) ||
    montant <= 0 ||
    !['MAD', 'EUR'].includes(devise) ||
    !payeurId ||
    Number.isNaN(new Date(date).getTime()) ||
    (participantsIds && participantsIds.length === 0)
  ) {
    return null;
  }

  const montantMAD = Number(depense.montantMAD);
  const tauxChange = Number(depense.tauxChange);
  const montantArrondi = Math.round(montant * 100) / 100;
  const articles = Array.isArray(depense.articles)
    ? depense.articles
      .map((article, index) => {
        const nom = String(article?.nom ?? '').trim();
        const prix = Number(article?.prix);
        if (!nom || !Number.isFinite(prix) || prix <= 0) return null;
        return {
          id: convertirIdentifiant(article?.id) || `article-${index}`,
          nom,
          prix: Math.round(prix * 100) / 100,
        };
      })
      .filter(Boolean)
    : [];
  const categorie = String(depense.categorie || 'Autre').trim() || 'Autre';
  const payeurNom = String(depense.payeurNom || 'Colocataire').trim() || 'Colocataire';

  return {
    id,
    titre,
    montant: montantArrondi,
    devise,
    payeurId,
    payeurNom,
    // null marque les anciennes dépenses, partagées avec tous les membres.
    participantsIds,
    date: new Date(date).toISOString(),
    dateEcheance: dateEcheance && !Number.isNaN(new Date(dateEcheance).getTime())
      ? new Date(dateEcheance).toISOString()
      : null,
    rappelNotificationId: depense.rappelNotificationId
      ? String(depense.rappelNotificationId)
      : null,
    categorie,
    description: String(depense.description || '').trim(),
    articles,
    // MAD est la devise de calcul du groupe : une dépense MAD reste inchangée.
    // Une dépense en devise étrangère conserve son taux et son total calculé en MAD.
    montantMAD: devise === 'MAD'
      ? montantArrondi
      : Number.isFinite(montantMAD) && montantMAD > 0
        ? Math.round(montantMAD * 100) / 100
        : null,
    tauxChange: Number.isFinite(tauxChange) && tauxChange > 0 ? tauxChange : null,
    tauxSource: depense.tauxSource ? String(depense.tauxSource) : null,
    tauxDate: depense.tauxDate ? String(depense.tauxDate) : null,
    tauxEstime: Boolean(depense.tauxEstime),
  };
}

function depenseAjoutable(depense) {
  return Boolean(
    depense &&
    Array.isArray(depense.participantsIds) &&
    depense.participantsIds.length > 0 &&
    normaliserDepense(depense)
  );
}

function extraireListe(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.depenses)) return payload.depenses;
  if (Array.isArray(payload?.expenses)) return payload.expenses;
  return [];
}

function normaliserListeDepenses(payload) {
  const identifiants = new Set();
  return extraireListe(payload)
    .map(normaliserDepense)
    .filter((depense) => {
      if (!depense || identifiants.has(depense.id)) return false;
      identifiants.add(depense.id);
      return true;
    });
}

const expensesSlice = createSlice({
  name: 'expenses',
  initialState,
  reducers: {
    ajouterDepense: (state, action) => {
      const depense = action.payload;
      if (!depenseAjoutable(depense)) return;

      const normalisee = normaliserDepense(depense);
      if (!state.depenses.some((element) => String(element.id) === normalisee.id)) {
        state.depenses.unshift(normalisee);
      }
    },
    modifierDepense: (state, action) => {
      const normalisee = normaliserDepense(action.payload);
      if (!normalisee) return;
      const index = state.depenses.findIndex(
        (element) => String(element.id) === normalisee.id
      );
      if (index >= 0) state.depenses[index] = normalisee;
      else state.depenses.unshift(normalisee);
    },
    supprimerDepense: (state, action) => {
      const id = convertirIdentifiant(action.payload);
      state.depenses = state.depenses.filter((depense) => String(depense.id) !== id);
    },
    hydraterExpenses: (state, action) => {
      state.depenses = normaliserListeDepenses(action.payload);
    },
  },
});

export const { ajouterDepense, modifierDepense, supprimerDepense, hydraterExpenses } =
  expensesSlice.actions;
// Alias conservé pour les autres fichiers déjà présents dans l’application.
export const hydraterDepenses = hydraterExpenses;

export default expensesSlice.reducer;
