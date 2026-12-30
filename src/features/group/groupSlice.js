import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  groupe: null,
};

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    // Crée la colocation (nom + liste initiale des membres)
    creerGroupe: (state, action) => {
      state.groupe = action.payload;
    },
    // Ajoute un colocataire à la colocation existante
    ajouterMembre: (state, action) => {
      if (state.groupe) {
        if (!Array.isArray(state.groupe.membres)) {
          state.groupe.membres = [];
        }
        state.groupe.membres.push(action.payload);
      }
    },
    // Renomme la colocation
    modifierGroupe: (state, action) => {
      const nom = action.payload?.nom?.trim();
      if (state.groupe && nom) {
        state.groupe.nom = nom;
      }
    },
    // Modifie le nom d'un colocataire identifié par son ID
    modifierMembre: (state, action) => {
      const { id, nom } = action.payload || {};
      const nomPropre = nom?.trim();
      const membre = state.groupe?.membres?.find((item) => item.id === id);
      if (membre && nomPropre) {
        membre.nom = nomPropre;
      }
    },
    // Retire un colocataire de la colocation
    supprimerMembre: (state, action) => {
      if (state.groupe && Array.isArray(state.groupe.membres)) {
        state.groupe.membres = state.groupe.membres.filter(
          (m) => m.id !== action.payload
        );
      }
    },
    // Restaure le groupe chargé depuis SQLite
    hydraterGroup: (state, action) => {
      if (action.payload) {
        state.groupe = action.payload.groupe ?? null;
      }
    },
  },
});

export const {
  creerGroupe,
  ajouterMembre,
  modifierGroupe,
  modifierMembre,
  supprimerMembre,
  hydraterGroup,
} = groupSlice.actions;

export default groupSlice.reducer;
