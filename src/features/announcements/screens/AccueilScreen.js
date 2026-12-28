import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  FlatList,
  Alert,
  StyleSheet,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import CarteStat from '../../../components/CarteStat';
import { supprimerAnnonce } from '../announcementsSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

// Tableau vide constant : évite les warnings Redux (règle du projet)
const MEMBRES_VIDES = [];

// Texte affiché quand le module d'un autre membre n'est pas encore branché
const NON_DISPONIBLE = { valeur: '—', detail: 'Bientôt disponible' };

// Les 3 fonctions ci-dessous calculent le contenu des cartes.
// Elles reçoivent undefined si le slice n'existe pas encore dans le store.
function resumeDepenses(depenses) {
  if (!depenses) return NON_DISPONIBLE;
  const total = depenses.reduce(
    (somme, d) => somme + (Number(d.montantMAD) || 0),
    0
  );
  return {
    valeur: `${Math.round(total)} MAD`,
    detail: `${depenses.length} dépense(s)`,
  };
}

function resumeMenage(taches) {
  if (!taches) return NON_DISPONIBLE;
  const aFaire = taches.filter((t) => !t.terminee).length;
  return { valeur: aFaire, detail: 'tâche(s) à faire' };
}

function resumeCourses(articles) {
  if (!articles) return NON_DISPONIBLE;
  const aAcheter = articles.filter((a) => !a.achete).length;
  return { valeur: aAcheter, detail: 'article(s) à acheter' };
}

function formaterDate(dateISO) {
  const date = new Date(dateISO);
  return Number.isNaN(date.getTime()) ? '' : date.toLocaleDateString('fr-FR');
}

export default function AccueilScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const groupe = useSelector((state) => state.group.groupe);
  const membres = useSelector(
    (state) => state.group.groupe?.membres ?? MEMBRES_VIDES
  );
  const annonces = useSelector((state) => state.announcements.annonces);

  // Le ?. protège l'écran si le module d'un autre membre est absent
  const depenses = resumeDepenses(
    useSelector((state) => state.expenses?.depenses)
  );
  const menage = resumeMenage(useSelector((state) => state.chores?.taches));
  const courses = resumeCourses(
    useSelector((state) => state.shopping?.articles)
  );

  const handleSupprimer = (annonce) => {
    Alert.alert('Supprimer', `Supprimer l'annonce « ${annonce.titre} » ?`, [
      { text: 'Annuler', style: 'cancel' },
      {
        text: 'Supprimer',
        style: 'destructive',
        onPress: () => dispatch(supprimerAnnonce(annonce.id)),
      },
    ]);
  };

  const enTete = (
    <View>
      <Text style={styles.bonjour}>
        Bonjour, {utilisateur?.nom || 'colocataire'}
      </Text>
      <Text style={styles.sousTitre}>
        {groupe ? groupe.nom : "Crée ta colocation dans l'onglet Groupe."}
      </Text>

      <View style={styles.ligne}>
        <CarteStat
          icone="wallet-outline"
          titre="Dépenses"
          valeur={depenses.valeur}
          detail={depenses.detail}
          onPress={() => navigation.navigate('Dépenses')}
        />
        <CarteStat
          icone="sparkles-outline"
          titre="Ménage"
          valeur={menage.valeur}
          detail={menage.detail}
          onPress={() => navigation.navigate('Ménage')}
        />
      </View>
      <View style={styles.ligne}>
        <CarteStat
          icone="cart-outline"
          titre="Courses"
          valeur={courses.valeur}
          detail={courses.detail}
          onPress={() => navigation.navigate('Courses')}
        />
        <CarteStat
          icone="people-outline"
          titre="Groupe"
          valeur={membres.length}
          detail="colocataire(s)"
          onPress={() => navigation.navigate('Groupe')}
        />
      </View>

      <View style={styles.enTeteAnnonces}>
        <Text style={styles.titreSection}>Annonces</Text>
        <TouchableOpacity
          style={styles.boutonAjout}
          onPress={() => navigation.navigate('AjouterAnnonce')}
          accessibilityRole="button"
        >
          <Ionicons name="add" size={18} color={colors.surface} />
          <Text style={styles.texteBouton}>Nouvelle</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.contenu}
      data={annonces}
      keyExtractor={(item) => item.id}
      ListHeaderComponent={enTete}
      ListEmptyComponent={
        <Text style={styles.vide}>Aucune annonce pour le moment.</Text>
      }
      renderItem={({ item }) => (
        <View style={styles.annonce}>
          <View style={styles.annonceEntete}>
            <Text style={styles.annonceTitre}>{item.titre}</Text>
            {/* Seul l'auteur peut supprimer son annonce */}
            {item.auteurId === utilisateur?.id ? (
              <TouchableOpacity
                onPress={() => handleSupprimer(item)}
                accessibilityRole="button"
                accessibilityLabel={`Supprimer ${item.titre}`}
                hitSlop={spacing.sm}
              >
                <Ionicons
                  name="trash-outline"
                  size={18}
                  color={colors.danger}
                />
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={styles.annonceMessage}>{item.message}</Text>
          <Text style={styles.annonceInfos}>
            {item.auteurNom} · {formaterDate(item.date)}
          </Text>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contenu: {
    padding: spacing.md,
  },
  bonjour: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.primary,
  },
  sousTitre: {
    fontSize: 14,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.md,
  },
  ligne: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  enTeteAnnonces: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    marginBottom: spacing.md,
  },
  titreSection: {
    fontSize: 18,
    fontWeight: 'bold',
    color: colors.text,
  },
  boutonAjout: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.primary,
    borderRadius: spacing.radiusSm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  texteBouton: {
    color: colors.surface,
    fontWeight: 'bold',
  },
  annonce: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  annonceEntete: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  annonceTitre: {
    flex: 1,
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.text,
  },
  annonceMessage: {
    fontSize: 14,
    color: colors.text,
    marginBottom: spacing.sm,
  },
  annonceInfos: {
    fontSize: 12,
    color: colors.textMuted,
  },
  vide: {
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.lg,
  },
});
