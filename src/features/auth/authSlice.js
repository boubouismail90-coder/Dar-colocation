import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  utilisateur: null,
  token: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    inscrire: (state, action) => {
      state.utilisateur = action.payload.utilisateur;
      state.token = action.payload.token;
    },
    connecter: (state, action) => {
      state.utilisateur = action.payload.utilisateur;
      state.token = action.payload.token;
    },
    deconnecter: (state) => {
      state.utilisateur = null;
      state.token = null;
    },
    hydraterAuth: (state, action) => {
      if (action.payload) {
        state.utilisateur = action.payload.utilisateur ?? null;
        state.token = action.payload.token ?? null;
      }
    },
  },
});

export const { inscrire, connecter, deconnecter, hydraterAuth } =
  authSlice.actions;

export default authSlice.reducer;
