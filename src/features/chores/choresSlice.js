
import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  taches: [],
};

const choresSlice = createSlice({
  name: 'chores',
  initialState,

  reducers: {
    // Ajouter une tâche
    ajouterTache: (state, action) => {
      const {
        id,
        titre,
        description,
        membreId,
        dateEcheance,
      } = action.payload || {};

      if (!id || !titre?.trim() || !membreId) {
        return;
      }

      const existe = state.taches.some(
        (tache) => tache.id === id
      );

      if (existe) return;

      state.taches.push({
        id,
        titre: titre.trim(),
        description: description?.trim() || '',
        membreId,
        dateEcheance: dateEcheance || null,
        terminee: false,
        dateCreation: new Date().toISOString(),
      });
    },

    // Modifier les champs d'une tache sans changer sa date de creation.
    modifierTache: (state, action) => {
      const { id, titre, description, membreId, dateEcheance } =
        action.payload || {};
      const tache = state.taches.find((item) => item.id === id);

      if (!tache || !titre?.trim() || !membreId) return;

      tache.titre = titre.trim();
      tache.description = description?.trim() || '';
      tache.membreId = membreId;
      tache.dateEcheance = dateEcheance?.trim() || null;
    },

    // Supprimer une tâche
    supprimerTache: (state, action) => {
      state.taches = state.taches.filter(
        (tache) => tache.id !== action.payload
      );
    },

    // Marquer une tâche comme terminée
    validerTache: (state, action) => {
      const tache = state.taches.find(
        (item) => item.id === action.payload
      );

      if (tache) {
        tache.terminee = true;
      }
    },

    // Réouvrir une tâche
    reouvrirTache: (state, action) => {
      const tache = state.taches.find(
        (item) => item.id === action.payload
      );

      if (tache) {
        tache.terminee = false;
      }
    },

    // Restaurer les données sauvegardées
    hydraterChores: (state, action) => {
      const donnees = action.payload;

      if (Array.isArray(donnees)) {
        state.taches = donnees;
      } else if (Array.isArray(donnees?.taches)) {
        state.taches = donnees.taches;
      }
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
