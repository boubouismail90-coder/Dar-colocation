import { createSlice } from '@reduxjs/toolkit';

// État initial exigé pour state.auth : { utilisateur, estConnecte }
const initialState = {
  utilisateur: null,     // { id, nom, email, motDePasse } une fois connecté
  estConnecte: false,
  comptesLocaux: [],    // Liste des comptes créés sur l'appareil (authentification locale)
  erreur: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    // Inscrit un nouvel utilisateur en local s'il n'existe pas déjà
    inscrireUtilisateur(state, action) {
      const { nom, email, motDePasse } = action.payload;
      const emailNettoye = email.trim().toLowerCase();

      const existeDeja = state.comptesLocaux.some(
        (compte) => compte.email.toLowerCase() === emailNettoye
      );

      if (existeDeja) {
        state.erreur = 'Un compte existe déjà avec cet email.';
        return;
      }

      const nouvelUtilisateur = {
        id: Date.now().toString(),
        nom: nom.trim(),
        email: emailNettoye,
        motDePasse,
      };

      state.comptesLocaux.push(nouvelUtilisateur);
      state.utilisateur = nouvelUtilisateur;
      state.estConnecte = true;
      state.erreur = null;
    },

    // Connecte un utilisateur existant depuis les comptes locaux
    connecterUtilisateur(state, action) {
      const { email, motDePasse } = action.payload;
      const emailNettoye = email.trim().toLowerCase();

      const compte = state.comptesLocaux.find(
        (c) => c.email.toLowerCase() === emailNettoye && c.motDePasse === motDePasse
      );

      if (!compte) {
        state.erreur = 'Email ou mot de passe incorrect.';
        return;
      }

      state.utilisateur = compte;
      state.estConnecte = true;
      state.erreur = null;
    },

    // Déconnecte l'utilisateur courant tout en gardant les comptes locaux
    deconnecterUtilisateur(state) {
      state.utilisateur = null;
      state.estConnecte = false;
      state.erreur = null;
    },

    // Recharge l'état depuis AsyncStorage au démarrage de l'application
    hydraterAuth(state, action) {
      if (!action.payload) {
        return;
      }
      state.utilisateur = action.payload.utilisateur ?? null;
      state.estConnecte = Boolean(action.payload.estConnecte);
      state.comptesLocaux = Array.isArray(action.payload.comptesLocaux)
        ? action.payload.comptesLocaux
        : [];
      state.erreur = null;
    },

    effacerErreurAuth(state) {
      state.erreur = null;
    },
  },
});

export const {
  inscrireUtilisateur,
  connecterUtilisateur,
  deconnecterUtilisateur,
  hydraterAuth,
  effacerErreurAuth,
} = authSlice.actions;

export default authSlice.reducer;