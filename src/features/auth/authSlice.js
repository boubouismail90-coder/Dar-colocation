import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  utilisateur: null,
  utilisateurs: [],
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    inscrire: (state, action) => {
      state.utilisateurs.push(action.payload);
      state.utilisateur = action.payload;
    },
    connecter: (state, action) => {
      state.utilisateur = action.payload;
    },
    deconnecter: (state) => {
      state.utilisateur = null;
    },
    hydraterAuth: (state, action) => {
      if (action.payload) {
        state.utilisateur = action.payload.utilisateur ?? null;
        state.utilisateurs = action.payload.utilisateurs ?? [];
      }
    },
  },
});

export const { inscrire, connecter, deconnecter, hydraterAuth } =
  authSlice.actions;

export default authSlice.reducer;