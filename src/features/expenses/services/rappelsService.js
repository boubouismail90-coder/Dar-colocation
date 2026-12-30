import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

// Sur mobile, définit comment afficher une notification reçue quand l'app est ouverte
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

// Annule un rappel local précédemment planifié (sans bloquer si l'ID n'existe plus)
export async function annulerRappelEcheance(notificationId) {
  if (Platform.OS === 'web' || !notificationId) return;
  await Notifications.cancelScheduledNotificationAsync(notificationId).catch(() => {});
}

// Programme une notification locale à 9h00 le jour de l'échéance d'une dépense
export async function programmerRappelEcheance({
  ancienneNotificationId,
  titre,
  dateEcheance,
}) {
  if (Platform.OS === 'web') return null;

  if (ancienneNotificationId) {
    await annulerRappelEcheance(ancienneNotificationId);
  }
  if (!dateEcheance) return null;

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('factures', {
      name: 'Rappels de factures',
      importance: 6,
    });
  }

  let permissions = await Notifications.getPermissionsAsync();
  if (permissions.status !== 'granted') {
    permissions = await Notifications.requestPermissionsAsync();
  }
  if (permissions.status !== 'granted') return null;

  const date = new Date(dateEcheance);
  if (Number.isNaN(date.getTime())) return null;
  date.setHours(9, 0, 0, 0);
  if (date.getTime() <= Date.now()) {
    date.setTime(Date.now() + 60_000);
  }

  return Notifications.scheduleNotificationAsync({
    content: {
      title: 'Échéance de dépense aujourd’hui',
      body: `${titre} arrive à échéance. Pensez à régler votre part.`,
      data: { type: 'expense-due' },
      sound: 'default',
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date,
      ...(Platform.OS === 'android' ? { channelId: 'factures' } : {}),
    },
  });
}
