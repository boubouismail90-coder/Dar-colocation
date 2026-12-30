import { createSlice } from '@reduxjs/toolkit';

const initialState = { taches: [] };

const choresSlice = createSlice({
  name: 'chores',
  initialState,
  reducers: {
    // Ajoute une tâche complète et commence avec le statut « à faire ».
    ajouterTache: (state, action) => {
      const tache = action.payload;
      if (!tache?.id || !tache.titre?.trim() || !tache.membreId) return;
      if (state.taches.some((item) => item.id === tache.id)) return;

      state.taches.push({
        id: tache.id,
        titre: tache.titre.trim(),
        description: tache.description?.trim() || '',
        membreId: tache.membreId,
        dateEcheance: tache.dateEcheance || null,
        terminee: false,
        dateCreation: new Date().toISOString(),
      });
    },

    // Cherche une tâche avec son id puis change ses champs.
    modifierTache: (state, action) => {
      const changements = action.payload;
      const tache = state.taches.find((item) => item.id === changements.id);
      if (!tache || !changements.titre?.trim() || !changements.membreId) return;

      tache.titre = changements.titre.trim();
      tache.description = changements.description?.trim() || '';
      tache.membreId = changements.membreId;
      tache.dateEcheance = changements.dateEcheance || null;
    },

    supprimerTache: (state, action) => {
      state.taches = state.taches.filter((item) => item.id !== action.payload);
    },

    validerTache: (state, action) => {
      const tache = state.taches.find((item) => item.id === action.payload);
      if (tache) tache.terminee = true;
    },

    reouvrirTache: (state, action) => {
      const tache = state.taches.find((item) => item.id === action.payload);
      if (tache) tache.terminee = false;
    },

    // Remet dans Redux les tâches lues depuis SQLite.
    hydraterChores: (state, action) => {
      const taches = Array.isArray(action.payload)
        ? action.payload
        : action.payload?.taches;
      if (Array.isArray(taches)) state.taches = taches;
    },
  },
});

export const {
  ajouterTache,
  modifierTache,
  supprimerTache,
  validerTache,
  reouvrirTache,
  hydraterChores,
} = choresSlice.actions;

export default choresSlice.reducer;
