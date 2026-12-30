import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Provider } from 'react-redux';
import { StatusBar } from 'expo-status-bar';
import { store } from './src/store/store';
import {
  chargerSliceStrict,
  chargerDonneesUtilisateur,
  migrerDonneesGlobalesUtilisateur,
  migrerAsyncStorageVersSQLite,
} from './src/store/storage';
import { hydraterAuth } from './src/features/auth/authSlice';
import { hydraterGroup } from './src/features/group/groupSlice';
import { hydraterChores } from './src/features/chores/choresSlice';
import { hydraterAnnouncements } from './src/features/announcements/announcementsSlice';
import { hydraterShopping } from './src/features/shopping/shoppingSlice';
import { hydraterExpenses } from './src/features/expenses/expensesSlice';
import RootNavigator from './src/navigation/RootNavigator';
import { colors } from './src/theme/colors';

function AppContenu() {
  const [pret, setPret] = useState(false);
  const [erreur, setErreur] = useState('');
  const [tentative, setTentative] = useState(0);

  useEffect(() => {
    async function initialiserDonnees() {
      try {
        await migrerAsyncStorageVersSQLite();
        const authSauvegarde = await chargerSliceStrict('auth');
        const utilisateurs = Array.isArray(authSauvegarde?.utilisateurs)
          ? authSauvegarde.utilisateurs
          : [];
        // Les anciennes clés globales ont été créées avant l'isolation des
        // comptes; elles appartiennent au premier compte enregistré.
        const proprietaireMigration =
          utilisateurs[0]?.id ?? authSauvegarde?.utilisateur?.id ?? null;

        // La migration ne s'exécute qu'avec le compte propriétaire identifié.
        // Les clés historiques restent intactes après leur copie.
        await migrerDonneesGlobalesUtilisateur(proprietaireMigration);

        const utilisateurActif = authSauvegarde?.utilisateur ?? null;
        let groupSauvegarde = null;
        let choresSauvegarde = [];
        let annoncesSauvegardees = [];
        let shoppingSauvegarde = null;
        let expensesSauvegardees = null;
        if (utilisateurActif?.id !== undefined && utilisateurActif?.id !== null) {
          [
            groupSauvegarde,
            choresSauvegarde,
            annoncesSauvegardees,
            shoppingSauvegarde,
            expensesSauvegardees,
          ] = await Promise.all([
            chargerDonneesUtilisateur(utilisateurActif.id, 'group'),
            chargerDonneesUtilisateur(utilisateurActif.id, 'chores'),
            chargerDonneesUtilisateur(utilisateurActif.id, 'announcements'),
            chargerDonneesUtilisateur(utilisateurActif.id, 'shopping'),
            chargerDonneesUtilisateur(utilisateurActif.id, 'expenses'),
          ]);
        }

        store.dispatch(hydraterAuth(authSauvegarde));
        store.dispatch(hydraterGroup(groupSauvegarde ?? { groupe: null }));
        store.dispatch(hydraterChores(choresSauvegarde ?? []));
        store.dispatch(hydraterAnnouncements(annoncesSauvegardees ?? []));
        store.dispatch(hydraterShopping(shoppingSauvegarde ?? { articles: [], frigo: [] }));
        store.dispatch(hydraterExpenses(expensesSauvegardees ?? { depenses: [] }));
        setErreur('');
        setPret(true);
      } catch (erreurInitialisation) {
        setErreur(
          erreurInitialisation?.message ||
            'Les données n’ont pas pu être chargées. Réessayez.'
        );
      }
    }

    initialiserDonnees();
  }, [tentative]);

  if (!pret) {
    return (
      <View style={styles.chargement}>
        {erreur ? (
          <>
            <Text style={styles.erreur}>{erreur}</Text>
            <TouchableOpacity onPress={() => {
              setErreur('');
              setTentative((valeur) => valeur + 1);
            }}>
              <Text style={styles.reessayer}>Réessayer</Text>
            </TouchableOpacity>
          </>
        ) : (
          <ActivityIndicator size="large" color={colors.primary} />
        )}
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
  erreur: {
    color: colors.danger || '#C62828',
    textAlign: 'center',
    marginHorizontal: 24,
    marginBottom: 16,
  },
  reessayer: {
    color: colors.primary,
    fontWeight: 'bold',
  },
});
