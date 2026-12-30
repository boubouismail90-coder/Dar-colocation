import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  groupe: null,
};

const groupSlice = createSlice({
  name: 'group',
  initialState,
  reducers: {
    creerGroupe: (state, action) => {
      state.groupe = action.payload;
    },
    ajouterMembre: (state, action) => {
      if (state.groupe) {
        if (!Array.isArray(state.groupe.membres)) {
          state.groupe.membres = [];
        }
        state.groupe.membres.push(action.payload);
      }
    },
    modifierGroupe: (state, action) => {
      const nom = action.payload?.nom?.trim();
      if (state.groupe && nom) {
        state.groupe.nom = nom;
      }
    },
    modifierMembre: (state, action) => {
      const { id, nom } = action.payload || {};
      const nomPropre = nom?.trim();
      const membre = state.groupe?.membres?.find((item) => item.id === id);
      if (membre && nomPropre) {
        membre.nom = nomPropre;
      }
    },
    supprimerMembre: (state, action) => {
      if (state.groupe && Array.isArray(state.groupe.membres)) {
        state.groupe.membres = state.groupe.membres.filter(
          (m) => m.id !== action.payload
        );
      }
    },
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
