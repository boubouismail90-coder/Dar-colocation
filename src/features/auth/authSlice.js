import { createSlice } from '@reduxjs/toolkit';

export function normaliserEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

const initialState = {
  utilisateur: null,
  utilisateurs: [],
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    inscrire: (state, action) => {
      const email = normaliserEmail(action.payload?.email);
      const existe = state.utilisateurs.some(
        (utilisateur) => normaliserEmail(utilisateur.email) === email
      );
      if (!email || existe) return;

      const utilisateur = { ...action.payload, email };
      state.utilisateurs.push(utilisateur);
      state.utilisateur = utilisateur;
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
