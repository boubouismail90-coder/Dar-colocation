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
        state.groupe.membres.push(action.payload);
      }
    },
    supprimerMembre: (state, action) => {
      if (state.groupe) {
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

export const { creerGroupe, ajouterMembre, supprimerMembre, hydraterGroup } =
  groupSlice.actions;

export default groupSlice.reducer;