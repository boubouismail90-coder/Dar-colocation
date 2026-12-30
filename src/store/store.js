import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../features/auth/authSlice';
import groupReducer from '../features/group/groupSlice';
import announcementsReducer from '../features/announcements/announcementsSlice';
import { sauvegarderSlice } from './storage';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    group: groupReducer,
    announcements: announcementsReducer,
  },
});

// Sauvegarde automatique dans AsyncStorage à chaque modification du state
store.subscribe(() => {
  const state = store.getState();
  sauvegarderSlice('auth', state.auth);
  sauvegarderSlice('group', state.group);
  sauvegarderSlice('announcements', state.announcements);
});