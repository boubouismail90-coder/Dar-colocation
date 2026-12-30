import React from 'react';
import {
  Alert,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useDispatch, useSelector } from 'react-redux';
import CarteStat from '../../../components/CarteStat';
import { supprimerAnnonce } from '../announcementsSlice';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

const LISTE_VIDE = [];
const NON_DISPONIBLE = { valeur: '—', detail: 'Bientôt disponible' };

function resumeDepenses(depenses) {
  if (!Array.isArray(depenses)) return NON_DISPONIBLE;
  const total = depenses.reduce(
    (somme, depense) => somme + (Number(depense.montantMAD) || 0),
    0
  );
  return {
    valeur: `${Math.round(total)} MAD`,
    detail: `${depenses.length} dépense(s)`,
  };
}

function resumeMenage(taches) {
  if (!Array.isArray(taches)) return NON_DISPONIBLE;
  const aFaire = taches.filter((tache) => !tache.terminee).length;
  return { valeur: aFaire, detail: 'tâche(s) à faire' };
}

function resumeCourses(articles) {
  if (!Array.isArray(articles)) return NON_DISPONIBLE;
  const aAcheter = articles.filter((article) => !article.achete).length;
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
    (state) => state.group.groupe?.membres ?? LISTE_VIDE
  );
  const annonces = useSelector(
    (state) => state.announcements?.annonces ?? LISTE_VIDE
  );
  const depenses = resumeDepenses(
    useSelector((state) => state.expenses?.depenses)
  );
  const menage = resumeMenage(
    useSelector((state) => state.chores?.taches)
  );
  const courses = resumeCourses(
    useSelector((state) => state.shopping?.articles)
  );

  const handleSupprimer = (annonce) => {
    Alert.alert('Supprimer l’annonce', `Supprimer « ${annonce.titre} » ?`, [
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
      <View style={styles.enteteAccueil}>
        <View style={styles.avatar}>
          <Ionicons name="home" size={22} color={colors.surface} />
        </View>
        <View style={styles.salutation}>
          <Text style={styles.bonjour}>Bonjour, {utilisateur?.nom || 'colocataire'}</Text>
          <Text style={styles.sousTitre}>
            {groupe ? groupe.nom : 'Crée ta colocation dans l’onglet Groupe.'}
          </Text>
        </View>
      </View>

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

      <View style={styles.enteteAnnonces}>
        <View>
          <Text style={styles.titreSection}>Annonces</Text>
          <Text style={styles.aideSection}>Les infos importantes de la colocation.</Text>
        </View>
        <TouchableOpacity
          accessibilityRole="button"
          style={styles.boutonAjout}
          onPress={() => navigation.navigate('AjouterAnnonce')}
          activeOpacity={0.82}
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
      keyExtractor={(item) => String(item.id)}
      ListHeaderComponent={enTete}
      ListEmptyComponent={
        <View style={styles.videCarte}>
          <View style={styles.videIcone}>
            <Ionicons name="chatbubble-ellipses-outline" size={23} color={colors.primary} />
          </View>
          <Text style={styles.videTitre}>Pas encore d’annonce</Text>
          <Text style={styles.vide}>Publie une première info pour tes colocataires.</Text>
        </View>
      }
      renderItem={({ item }) => (
        <View style={styles.annonce}>
          <View style={styles.annonceEntete}>
            <View style={styles.annonceIcone}>
              <Ionicons name="megaphone-outline" size={18} color={colors.primary} />
            </View>
            <Text style={styles.annonceTitre}>{item.titre}</Text>
            {item.auteurId === utilisateur?.id ? (
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Supprimer ${item.titre}`}
                hitSlop={spacing.sm}
                onPress={() => handleSupprimer(item)}
              >
                <Ionicons name="trash-outline" size={18} color={colors.danger} />
              </TouchableOpacity>
            ) : null}
          </View>
          <Text style={styles.annonceMessage}>{item.message}</Text>
          <View style={styles.annoncePied}>
            <Text style={styles.annonceAuteur}>{item.auteurNom}</Text>
            <Text style={styles.annonceDate}>{formaterDate(item.date)}</Text>
          </View>
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  contenu: { width: '100%', maxWidth: 700, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl },
  enteteAccueil: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, backgroundColor: colors.primary, borderRadius: spacing.radiusLg, padding: spacing.md, marginBottom: spacing.md, ...shadows.button },
  avatar: { width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.28)', alignItems: 'center', justifyContent: 'center' },
  salutation: { flex: 1 },
  bonjour: { fontSize: 20, fontWeight: '800', color: colors.white, letterSpacing: -0.2 },
  sousTitre: { fontSize: 13, color: colors.primaryLight, marginTop: 2 },
  ligne: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.sm },
  enteteAnnonces: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.sm, marginTop: spacing.lg, marginBottom: spacing.md },
  titreSection: { fontSize: 19, fontWeight: '800', color: colors.text, letterSpacing: -0.2 },
  aideSection: { color: colors.textMuted, fontSize: 12, marginTop: 2 },
  boutonAjout: { minHeight: 42, flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primary, borderRadius: spacing.radiusFull, paddingHorizontal: spacing.md, ...shadows.button },
  texteBouton: { color: colors.surface, fontSize: 13, fontWeight: '700' },
  annonce: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusMd, padding: spacing.md, marginBottom: spacing.sm, ...shadows.card },
  annonceEntete: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  annonceIcone: { width: 36, height: 36, borderRadius: 12, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  annonceTitre: { flex: 1, fontSize: 15, fontWeight: '700', color: colors.text },
  annonceMessage: { color: colors.text, fontSize: 14, lineHeight: 21, marginBottom: spacing.md },
  annoncePied: { flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.sm },
  annonceAuteur: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  annonceDate: { color: colors.textMuted, fontSize: 12 },
  videCarte: { alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: spacing.radiusMd, padding: spacing.xl, ...shadows.card },
  videIcone: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  videTitre: { color: colors.text, fontSize: 14, fontWeight: '700' },
  vide: { textAlign: 'center', color: colors.textMuted, fontSize: 12, marginTop: spacing.xs },
});
