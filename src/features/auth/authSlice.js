import { createSlice } from '@reduxjs/toolkit';

// Met l'email en minuscules et retire les espaces pour éviter les doublons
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
    // Crée un compte local (si l'email n'existe pas déjà) et le connecte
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
    // Enregistre le compte actif dans Redux
    connecter: (state, action) => {
      state.utilisateur = action.payload;
    },
    // Déconnecte l'utilisateur sans effacer la liste des comptes enregistrés
    deconnecter: (state) => {
      state.utilisateur = null;
    },
    // Restaure l'état d'authentification chargé depuis SQLite au démarrage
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
