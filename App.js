import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Provider } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { store } from './src/store/store';
import { chargerSlice } from './src/store/storage';
import { hydraterAuth } from './src/features/auth/authSlice';
import { hydraterGroup } from './src/features/group/groupSlice';
import { hydraterAnnouncements } from './src/features/announcements/announcementsSlice';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme/colors';

function AppContenu() {
  const [pret, setPret] = useState(false);

  useEffect(() => {
    async function initialiserDonnees() {
      const authSauvegarde = await chargerSlice('auth');
      const groupSauvegarde = await chargerSlice('group');
      const announcementsSauvegarde = await chargerSlice('announcements');

      if (authSauvegarde) {
        store.dispatch(hydraterAuth(authSauvegarde));
      }
      if (groupSauvegarde) {
        store.dispatch(hydraterGroup(groupSauvegarde));
      }
      if (announcementsSauvegarde) {
        store.dispatch(hydraterAnnouncements(announcementsSauvegarde));
      }

      setPret(true);
    }

    initialiserDonnees();
  }, []);

  if (!pret) {
    return (
      <View style={styles.chargement}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return <RootNavigator />;
}

export default function App() {
  return (
    <Provider store={store}>
      <StatusBar style="light" backgroundColor={colors.primary} />
      <AppContenu />
    </Provider>
  );
}

const styles = StyleSheet.create({
  chargement: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
});