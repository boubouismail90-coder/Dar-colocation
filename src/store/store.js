import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import groupReducer from '../features/group/groupSlice';
import expensesReducer from '../features/expenses/expensesSlice';
import planningReducer from '../features/home/planningSlice';
import { sauvegarderSlice } from './storage';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    group: groupReducer,
    expenses: expensesReducer,
    planning: planningReducer,
  },
});

// Sauvegarde locale automatique de tous les slices dans SQLite.
let dernierEtat = store.getState();
store.subscribe(() => {
  const state = store.getState();
  if (state.auth !== dernierEtat.auth) sauvegarderSlice('auth', state.auth);
  if (state.group !== dernierEtat.group) sauvegarderSlice('group', state.group);
  if (state.expenses !== dernierEtat.expenses) {
    sauvegarderSlice('expenses', state.expenses);
  }
  if (state.planning !== dernierEtat.planning) {
    sauvegarderSlice('planning', state.planning);
  }
  dernierEtat = state;
});
