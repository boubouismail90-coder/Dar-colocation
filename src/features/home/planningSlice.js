import { createSlice } from '@reduxjs/toolkit';

const initialState = { taches: [] };

function dateValide(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const [annee, mois, jour] = date.split('-').map(Number);
  const valeur = new Date(annee, mois - 1, jour);
  return valeur.getFullYear() === annee && valeur.getMonth() === mois - 1 && valeur.getDate() === jour;
}

function normaliserTache(tache) {
  if (!tache || typeof tache !== 'object') return null;
  const id = String(tache.id ?? '').trim();
  const titre = String(tache.titre ?? '').trim();
  const dateDebut = String(tache.dateDebut ?? '');
  const dateEcheance = String(tache.dateEcheance ?? '');
  if (!id || !titre || !dateValide(dateDebut) || !dateValide(dateEcheance) || dateDebut > dateEcheance) return null;
  return { id, titre, dateDebut, dateEcheance, faite: Boolean(tache.faite) };
}

const planningSlice = createSlice({
  name: 'planning',
  initialState,
  reducers: {
    ajouterTachePlanning: (state, action) => {
      const tache = normaliserTache(action.payload);
      if (tache && !state.taches.some((item) => item.id === tache.id)) state.taches.push(tache);
    },
    basculerTachePlanning: (state, action) => {
      const tache = state.taches.find((item) => item.id === String(action.payload));
      if (tache) tache.faite = !tache.faite;
    },
    supprimerTachePlanning: (state, action) => {
      state.taches = state.taches.filter((item) => item.id !== String(action.payload));
    },
    hydraterPlanning: (state, action) => {
      const taches = Array.isArray(action.payload?.taches) ? action.payload.taches : [];
      const ids = new Set();
      state.taches = taches.map(normaliserTache).filter((tache) => {
        if (!tache || ids.has(tache.id)) return false;
        ids.add(tache.id);
        return true;
      });
    },
  },
});

export const {
  ajouterTachePlanning,
  basculerTachePlanning,
  supprimerTachePlanning,
  hydraterPlanning,
} = planningSlice.actions;

export default planningSlice.reducer;
