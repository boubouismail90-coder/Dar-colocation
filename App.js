import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View, StyleSheet } from 'react-native';
import { Provider } from 'react-redux';
import { useSelector } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { store } from './src/store/store';
import { chargerSlice } from './src/store/storage';
import { hydraterAuth } from './src/features/auth/authSlice';
import { hydraterGroup } from './src/features/group/groupSlice';
import { hydraterExpenses } from './src/features/expenses/expensesSlice';
import { hydraterPlanning } from './src/features/home/planningSlice';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme/colors';
import { enregistrerAppareilPourNotifications } from './src/services/notificationsApi';

function AppContenu() {
  const [pret, setPret] = useState(false);
  const token = useSelector((state) => state.auth.token);

  useEffect(() => {
    async function initialiserDonnees() {
      const authSauvegarde = await chargerSlice('auth');
      const groupSauvegarde = await chargerSlice('group');
      const expensesSauvegardees = await chargerSlice('expenses');
      const planningSauvegarde = await chargerSlice('planning');

      if (authSauvegarde) {
        store.dispatch(hydraterAuth(authSauvegarde));
      }
      if (groupSauvegarde) {
        store.dispatch(hydraterGroup(groupSauvegarde));
      }
      if (expensesSauvegardees) {
        store.dispatch(hydraterExpenses(expensesSauvegardees));
      }
      if (planningSauvegarde) {
        store.dispatch(hydraterPlanning(planningSauvegarde));
      }

      setPret(true);
    }

    initialiserDonnees();
  }, []);

  useEffect(() => {
    if (!pret || !token) return;
    enregistrerAppareilPourNotifications(token).catch((error) => {
      console.warn('Inscription aux notifications du groupe impossible :', error.message);
    });
  }, [pret, token]);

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
      <StatusBar style="dark" backgroundColor={colors.background} />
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
