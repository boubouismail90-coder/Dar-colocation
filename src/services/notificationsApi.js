import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { demanderApi } from './apiClient';

export async function enregistrerAppareilPourNotifications(token) {
  if (Platform.OS === 'web' || !token) return false;
  const projectId = process.env.EXPO_PUBLIC_EAS_PROJECT_ID
    || Constants.expoConfig?.extra?.eas?.projectId
    || Constants.easConfig?.projectId;
  if (!projectId) return false;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('depenses-groupe', {
      name: 'Dépenses de la colocation',
      importance: 6,
    });
  }

  let permissions = await Notifications.getPermissionsAsync();
  if (permissions.status !== 'granted') {
    permissions = await Notifications.requestPermissionsAsync();
  }
  if (permissions.status !== 'granted') return false;

  const pushToken = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await demanderApi('/notifications/device', {
    token,
    method: 'POST',
    body: { pushToken },
  });
  return true;
}

export function notifierDepenseAuGroupe(token, depense) {
  return demanderApi('/groups/current/expenses', {
    token,
    method: 'POST',
    body: {
      id: String(depense.id),
      titre: depense.titre,
      montant: depense.montant,
      devise: depense.devise,
      dateEcheance: depense.dateEcheance,
    },
  });
}

export function retirerRappelGroupe(token, id) {
  return demanderApi(`/groups/current/expenses/${encodeURIComponent(String(id))}`, {
    token,
    method: 'DELETE',
  });
}
