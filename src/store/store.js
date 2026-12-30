import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import groupReducer from '../features/group/groupSlice';
import choresReducer from '../features/chores/choresSlice';
import announcementsReducer from '../features/announcements/announcementsSlice';
import shoppingReducer from '../features/shopping/shoppingSlice';
import expensesReducer from '../features/expenses/expensesSlice';
import {
  sauvegarderSlice,
  sauvegarderDonneesUtilisateur,
} from './storage';

// Configure le store Redux global avec un reducer par module fonctionnel
export const store = configureStore({
  reducer: {
    auth: authReducer,
    group: groupReducer,
    chores: choresReducer,
    announcements: announcementsReducer,
    shopping: shoppingReducer,
    expenses: expensesReducer,
  },
});

// L'authentification garde sa clé globale historique. Les données personnelles
// sont isolées sous l'identifiant du compte actif. On mémorise le dernier ID
// pour éviter d'écraser les données du nouveau compte lors d'un changement de session.
let dernierUtilisateurId = store.getState().auth.utilisateur?.id ?? null;

store.subscribe(() => {
  const state = store.getState();
  sauvegarderSlice('auth', state.auth);

  const utilisateurId = state.auth.utilisateur?.id ?? null;
  if (utilisateurId !== dernierUtilisateurId) {
    dernierUtilisateurId = utilisateurId;
    return;
  }
  if (utilisateurId === null) return;

  sauvegarderDonneesUtilisateur(utilisateurId, 'group', state.group);
  sauvegarderDonneesUtilisateur(utilisateurId, 'chores', state.chores);
  sauvegarderDonneesUtilisateur(
    utilisateurId,
    'announcements',
    state.announcements
  );
  sauvegarderDonneesUtilisateur(utilisateurId, 'shopping', state.shopping);
  sauvegarderDonneesUtilisateur(utilisateurId, 'expenses', state.expenses);
});
