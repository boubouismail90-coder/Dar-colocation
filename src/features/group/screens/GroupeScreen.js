import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
  useWindowDimensions,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import { creerGroupe } from '../groupSlice';
import { deconnecter } from '../../auth/authSlice';
import { demanderApi } from '../../../services/apiClient';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';
import { typography } from '../../../theme/typography';

export default function GroupeScreen() {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const estDesktop = width >= spacing.desktopBreakpoint;
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const authToken = useSelector((state) => state.auth.token);
  const groupe = useSelector((state) => state.group.groupe);

  const [nomGroupe, setNomGroupe] = useState('');
  const [emailMembre, setEmailMembre] = useState('');
  const [erreur, setErreur] = useState('');
  const [chargement, setChargement] = useState(false);
  const nomGroupeLocal = groupe?.nom;

  useEffect(() => {
    if (!authToken || !utilisateur?.id) return undefined;
    let actif = true;
    async function synchroniserGroupe() {
      try {
        const distant = await demanderApi('/groups/current', { token: authToken });
        if (distant.groupe) {
          if (actif) dispatch(creerGroupe(distant.groupe));
        } else if (nomGroupeLocal) {
          const cree = await demanderApi('/groups', {
            token: authToken,
            method: 'POST',
            body: { nom: nomGroupeLocal },
          });
          if (actif) dispatch(creerGroupe(cree.groupe));
        }
      } catch (erreurSync) {
        if (actif) setErreur(erreurSync.message || 'Impossible de synchroniser la colocation.');
      }
    }
    synchroniserGroupe();
    return () => { actif = false; };
  }, [authToken, dispatch, nomGroupeLocal, utilisateur?.id]);

  const handleCreerGroupe = async () => {
    const nomPropre = nomGroupe.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer un nom de colocation.');
      return;
    }

    setErreur('');
    setChargement(true);
    try {
      const resultat = await demanderApi('/groups', {
        token: authToken,
        method: 'POST',
        body: { nom: nomPropre },
      });
      dispatch(creerGroupe(resultat.groupe));
      setNomGroupe('');
    } catch (erreurCreation) {
      setErreur(erreurCreation.message || 'Impossible de créer le groupe.');
    } finally {
      setChargement(false);
    }
  };

  const handleAjouterMembre = async () => {
    const emailPropre = emailMembre.trim().toLowerCase();
    if (!emailPropre) {
      setErreur('Entrez l’e-mail d’un compte déjà inscrit dans l’application.');
      return;
    }

    setErreur('');
    setChargement(true);
    try {
      const resultat = await demanderApi('/groups/current/members', {
        token: authToken,
        method: 'POST',
        body: { email: emailPropre },
      });
      dispatch(creerGroupe({ ...groupe, membres: resultat.membres }));
      setEmailMembre('');
    } catch (erreurAjout) {
      setErreur(erreurAjout.message || 'Impossible d’ajouter ce membre.');
    } finally {
      setChargement(false);
    }
  };
  const handleSupprimerMembre = (id, nom) => {
    Alert.alert(
      'Supprimer',
      `Retirer ${nom} de la colocation ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: async () => {
            try {
              const resultat = await demanderApi(`/groups/current/members/${encodeURIComponent(String(id))}`, {
                token: authToken,
                method: 'DELETE',
              });
              dispatch(creerGroupe({ ...groupe, membres: resultat.membres }));
            } catch (erreurSuppression) {
              setErreur(erreurSuppression.message || 'Impossible de retirer ce membre.');
            }
          },
        },
      ]
    );
  };

  return (
    <View
      style={[
        styles.container,
        estDesktop ? styles.containerDesktop : styles.containerMobile,
      ]}
    >
      <View style={styles.pageHeader}>
        <View style={styles.pageHeaderCopy}>
          <Text style={styles.eyebrow}>VOTRE FOYER</Text>
          <Text style={styles.title}>Colocation</Text>
          <Text style={styles.subtitle}>Gérez votre groupe et ses colocataires.</Text>
        </View>
      </View>

      {erreur ? (
        <View style={styles.erreurBox} accessibilityRole="alert">
          <Ionicons name="alert-circle-outline" size={17} color={colors.danger} />
          <Text style={styles.erreur}>{erreur}</Text>
        </View>
      ) : null}

      <View
        style={[
          styles.layout,
          estDesktop ? styles.layoutRow : styles.layoutMobile,
        ]}
      >
        <View style={[styles.sideColumn, estDesktop && styles.sideColumnDesktop]}>
          {/* En-tête utilisateur */}
          <View style={styles.carteUser}>
            <View style={styles.userAvatar}>
              <Text style={styles.userInitial}>
                {(utilisateur?.nom || 'C').trim().charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={styles.userCopy}>
              <Text style={styles.labelMuted}>Connecté en tant que</Text>
              <Text style={styles.nomUser} numberOfLines={1}>
                {utilisateur ? utilisateur.nom : 'Colocataire'}
              </Text>
            </View>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel="Se déconnecter"
              style={styles.boutonDeconnexion}
              onPress={() => dispatch(deconnecter())}
            >
              <Ionicons name="log-out-outline" size={18} color={colors.danger} />
            </TouchableOpacity>
          </View>

          {groupe ? (
            <View style={styles.carteGroupe}>
              <View style={styles.groupeHeader}>
                <View style={styles.groupeIcon}>
                  <Ionicons name="home-outline" size={20} color={colors.primary} />
                </View>
                <View style={styles.groupeCopy}>
                  <Text style={styles.titre} numberOfLines={1}>{groupe.nom}</Text>
                  <Text style={styles.sousTitre}>
                    {groupe.membres.length} colocataire{groupe.membres.length > 1 ? 's' : ''}
                  </Text>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Ajouter un colocataire</Text>
              <View style={styles.rowInput}>
                <TextInput
                  style={[styles.input, styles.inputFlex]}
                  placeholder="E-mail du membre (compte inscrit)"
                  placeholderTextColor={colors.textMuted}
                  value={emailMembre}
                  onChangeText={setEmailMembre}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  returnKeyType="done"
                  onSubmitEditing={handleAjouterMembre}
                  editable={!chargement}
                />
                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel="Ajouter le colocataire"
                  style={styles.boutonAjout}
                  onPress={handleAjouterMembre}
                >
                  <Ionicons name="add" size={22} color={colors.white} />
                </TouchableOpacity>
              </View>
            </View>
          ) : null}
        </View>

        <View style={styles.mainColumn}>
          {groupe ? (
            <FlatList
              data={groupe.membres}
              keyExtractor={(item) => item.id}
              style={styles.membersCard}
              contentContainerStyle={styles.liste}
              showsVerticalScrollIndicator={false}
              ListHeaderComponent={
                <View style={styles.membersHeader}>
                  <Text style={styles.membersTitle}>Membres du groupe</Text>
                  <View style={styles.countBadge}>
                    <Text style={styles.countText}>{groupe.membres.length}</Text>
                  </View>
                </View>
              }
              ListEmptyComponent={
                <Text style={styles.vide}>Aucun colocataire pour le moment.</Text>
              }
              renderItem={({ item, index }) => (
                <View style={[styles.membreItem, index === 0 && styles.membreItemFirst]}>
                  <View style={styles.membreInfo}>
                    <View style={styles.membreAvatar}>
                      <Text style={styles.membreInitial}>
                        {(item.nom || '?').trim().charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <Text style={styles.membreNom} numberOfLines={1}>{item.nom}</Text>
                  </View>
                  {String(item.id) !== String(groupe.proprietaireId) ? (
                    <TouchableOpacity
                      accessibilityRole="button"
                      accessibilityLabel={`Retirer ${item.nom}`}
                      style={styles.boutonSupprimer}
                      onPress={() => handleSupprimerMembre(item.id, item.nom)}
                      hitSlop={spacing.sm}
                    >
                      <Ionicons name="trash-outline" size={16} color={colors.danger} />
                    </TouchableOpacity>
                  ) : null}
                </View>
              )}
            />
          ) : (
            /* Cas 1 : Aucun groupe créé */
            <View style={styles.emptyCard}>
              <View style={styles.emptyIcon}>
                <Ionicons name="home-outline" size={22} color={colors.primary} />
              </View>
              <Text style={styles.titre}>Créer le groupe de la maison</Text>
              <Text style={styles.sousTitre}>
                Donnez un nom à la maison que vous partagez, puis ajoutez les personnes qui y vivent.
              </Text>
              <TextInput
                style={styles.input}
                placeholder="Ex. Darna"
                placeholderTextColor={colors.textMuted}
                value={nomGroupe}
                onChangeText={setNomGroupe}
                returnKeyType="done"
                onSubmitEditing={handleCreerGroupe}
              />
              <TouchableOpacity
                accessibilityRole="button"
                style={styles.bouton}
                onPress={handleCreerGroupe}
                activeOpacity={0.86}
              >
                <Text style={styles.texteBouton}>Créer le groupe</Text>
                <Ionicons name="arrow-forward" size={17} color={colors.white} />
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    paddingHorizontal: 20,
    width: '100%',
    maxWidth: spacing.screenMax,
    alignSelf: 'center',
  },
  containerMobile: { paddingTop: 12 },
  containerDesktop: { paddingTop: 28, paddingHorizontal: 32 },
  pageHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  pageHeaderCopy: { flex: 1 },
  eyebrow: { ...typography.kicker, color: colors.primary, marginBottom: 6 },
  title: { ...typography.display, color: colors.text },
  subtitle: { color: colors.textMuted, fontSize: 14, marginTop: 4 },
  erreurBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dangerSoft,
    borderRadius: spacing.radiusSm,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 14,
  },
  erreur: { flex: 1, color: colors.danger, fontSize: 12, lineHeight: 17, marginLeft: 8 },
  layout: {},
  layoutRow: { flex: 1, flexDirection: 'row', gap: 20 },
  layoutMobile: { flex: 1, paddingBottom: spacing.tabBarSpace },
  sideColumn: {},
  sideColumnDesktop: { width: 360 },
  mainColumn: { flex: 1, minHeight: 0 },
  carteUser: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: 12,
    paddingRight: 10,
    borderRadius: spacing.radiusLg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  userAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  userInitial: { color: colors.primary, fontSize: 14, fontWeight: '700' },
  userCopy: { flex: 1, marginLeft: 11 },
  labelMuted: { fontSize: 11, fontWeight: '600', color: colors.textMuted },
  nomUser: { fontSize: 14, fontWeight: '600', color: colors.text, marginTop: 1 },
  boutonDeconnexion: {
    width: 36,
    height: 36,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
  },
  carteGroupe: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: spacing.radiusLg,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  groupeHeader: { flexDirection: 'row', alignItems: 'center', marginBottom: 16 },
  groupeIcon: {
    width: 40,
    height: 40,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  groupeCopy: { flex: 1, marginLeft: 11 },
  titre: { ...typography.section, color: colors.text },
  sousTitre: { fontSize: 12, color: colors.textMuted, marginTop: 2 },
  fieldLabel: { fontSize: 12, fontWeight: '600', color: colors.textMuted, marginBottom: 6 },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusMd,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: spacing.md,
    color: colors.text,
    fontSize: 14,
  },
  rowInput: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inputFlex: { flex: 1, minWidth: 0, marginBottom: 0 },
  bouton: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: spacing.radiusMd,
    ...shadows.hero,
  },
  boutonAjout: {
    width: 44,
    height: 44,
    backgroundColor: colors.primary,
    borderRadius: spacing.radiusMd,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texteBouton: { color: colors.white, fontWeight: '700', fontSize: 14 },
  emptyCard: {
    width: '100%',
    maxWidth: 520,
    backgroundColor: colors.surface,
    padding: 24,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  emptyIcon: {
    width: 44,
    height: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    marginBottom: 14,
  },
  membersCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: spacing.radiusLg,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadows.card,
  },
  liste: { paddingHorizontal: spacing.md, paddingBottom: spacing.sm },
  membersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  membersTitle: { ...typography.cardTitle, color: colors.text },
  countBadge: {
    minWidth: 26,
    height: 22,
    paddingHorizontal: 7,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 6,
    backgroundColor: colors.primarySoft,
  },
  countText: { color: colors.primary, fontSize: 11, fontWeight: '700' },
  membreItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  membreItemFirst: { borderTopWidth: 0 },
  membreInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', marginRight: spacing.sm },
  membreAvatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
  },
  membreInitial: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  membreNom: { flex: 1, fontSize: 14, color: colors.text, fontWeight: '600', marginLeft: 11 },
  boutonSupprimer: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.dangerSoft,
  },
  vide: {
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.lg,
    fontSize: 13,
  },
});
