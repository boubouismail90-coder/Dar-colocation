import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  Alert,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import {
  creerGroupe,
  ajouterMembre,
  modifierGroupe,
  modifierMembre,
  supprimerMembre,
} from '../groupSlice';
import { terminerSession } from '../../../store/accountSession';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

export default function GroupeScreen() {
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const groupe = useSelector((state) => state.group.groupe);
  const membres = Array.isArray(groupe?.membres) ? groupe.membres : [];

  const [nomGroupe, setNomGroupe] = useState('');
  const [nomMembre, setNomMembre] = useState('');
  const [editionNomGroupe, setEditionNomGroupe] = useState(false);
  const [membreEnEditionId, setMembreEnEditionId] = useState(null);
  const [erreur, setErreur] = useState('');

  // Vérifie si un colocataire porte déjà ce nom (en excluant un ID en édition)
  const nomMembreExiste = (nom, exclureId = null) =>
    membres.some(
      (m) => m.id !== exclureId && m.nom.toLowerCase() === nom.toLowerCase()
    );

  // Sauvegarde le compte courant dans SQLite puis déconnecte l'utilisateur
  const handleDeconnexion = async () => {
    try {
      await dispatch(terminerSession());
    } catch (erreurSauvegarde) {
      Alert.alert(
        'Déconnexion impossible',
        erreurSauvegarde.message || 'Les données n’ont pas pu être sauvegardées.'
      );
    }
  };

  // Crée la colocation en ajoutant automatiquement l'utilisateur connecté
  const handleCreerGroupe = () => {
    const nomPropre = nomGroupe.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer un nom de colocation.');
      return;
    }

    setErreur('');
    dispatch(
      creerGroupe({
        id: Date.now().toString(),
        nom: nomPropre,
        membres: utilisateur
          ? [{ id: utilisateur.id, nom: utilisateur.nom }]
          : [],
      })
    );
    setNomGroupe('');
  };

  // Ajoute un nouveau colocataire après vérification des doublons
  const handleAjouterMembre = () => {
    const nomPropre = nomMembre.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer le nom du colocataire.');
      return;
    }

    if (nomMembreExiste(nomPropre)) {
      setErreur('Ce colocataire est déjà dans le groupe.');
      return;
    }

    setErreur('');
    dispatch(
      ajouterMembre({
        id: Date.now().toString(),
        nom: nomPropre,
      })
    );
    setNomMembre('');
  };

  // Met à jour le nom de la colocation
  const handleModifierNomGroupe = () => {
    const nomPropre = nomGroupe.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer un nom de colocation.');
      return;
    }

    dispatch(modifierGroupe({ nom: nomPropre }));
    setNomGroupe('');
    setEditionNomGroupe(false);
    setErreur('');
  };

  // Prépare le formulaire pour renommer un colocataire existant
  const handleDemarrerEditionMembre = (membre) => {
    setMembreEnEditionId(membre.id);
    setNomMembre(membre.nom);
    setErreur('');
  };

  // Enregistre le nouveau nom d'un colocataire après vérification des doublons
  const handleModifierMembre = () => {
    const nomPropre = nomMembre.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer le nom du colocataire.');
      return;
    }

    if (nomMembreExiste(nomPropre, membreEnEditionId)) {
      setErreur('Ce colocataire est déjà dans le groupe.');
      return;
    }

    dispatch(modifierMembre({ id: membreEnEditionId, nom: nomPropre }));
    setMembreEnEditionId(null);
    setNomMembre('');
    setErreur('');
  };

  const annulerEditionMembre = () => {
    setMembreEnEditionId(null);
    setNomMembre('');
    setErreur('');
  };

  // Demande confirmation avant de retirer un colocataire du groupe
  const handleSupprimerMembre = (id, nom) => {
    Alert.alert(
      'Supprimer',
      `Retirer ${nom} de la colocation ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => {
            dispatch(supprimerMembre(id));
            if (membreEnEditionId === id) {
              setMembreEnEditionId(null);
              setNomMembre('');
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      {/* En-tête utilisateur */}
      <View style={styles.carteUser}>
        <View>
          <Text style={styles.labelMuted}>Connecté en tant que</Text>
          <Text style={styles.nomUser}>
            {utilisateur ? utilisateur.nom : 'Colocataire'}
          </Text>
        </View>
        <TouchableOpacity
          style={styles.boutonDeconnexion}
          onPress={handleDeconnexion}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger} />
        </TouchableOpacity>
      </View>

      {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

      {/* Cas 1 : Aucun groupe créé */}
      {!groupe ? (
        <View style={styles.carte}>
          <Text style={styles.titre}>Créer ma colocation</Text>
          <Text style={styles.sousTitre}>
            Donne un nom à ton logement pour inviter tes colocataires.
          </Text>
          <Text style={styles.label}>Nom du groupe</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Appartement Maarif"
            placeholderTextColor={colors.textMuted}
            value={nomGroupe}
            onChangeText={setNomGroupe}
          />
          <TouchableOpacity style={styles.bouton} onPress={handleCreerGroupe}>
            <Text style={styles.texteBouton}>Créer le groupe</Text>
          </TouchableOpacity>
        </View>
      ) : (
        /* Cas 2 : Groupe existant */
        <View style={styles.flex}>
          <View style={styles.carte}>
            <View style={styles.enteteGroupe}>
              {editionNomGroupe ? (
                <TextInput
                  style={[styles.input, styles.inputNomGroupe]}
                  placeholder="Nom du groupe"
                  placeholderTextColor={colors.textMuted}
                  value={nomGroupe}
                  onChangeText={setNomGroupe}
                  accessibilityLabel="Nom du groupe"
                  returnKeyType="done"
                  onSubmitEditing={handleModifierNomGroupe}
                />
              ) : (
                <Text style={[styles.titre, styles.nomGroupe]}>{groupe.nom || 'Ma colocation'}</Text>
              )}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={editionNomGroupe ? 'Annuler la modification du groupe' : 'Modifier le nom du groupe'}
                style={styles.boutonIcone}
                onPress={() => {
                  if (editionNomGroupe) {
                    setEditionNomGroupe(false);
                    setNomGroupe('');
                    setErreur('');
                  } else {
                    setNomGroupe(groupe.nom || '');
                    setEditionNomGroupe(true);
                    setErreur('');
                  }
                }}
              >
                <Ionicons name={editionNomGroupe ? 'close' : 'create-outline'} size={20} color={colors.primary} />
              </TouchableOpacity>
            </View>
            <Text style={styles.sousTitre}>
              {membres.length} colocataire(s)
            </Text>
            {editionNomGroupe ? (
              <TouchableOpacity style={styles.bouton} onPress={handleModifierNomGroupe}>
                <Text style={styles.texteBouton}>Enregistrer le nom</Text>
              </TouchableOpacity>
            ) : null}

            <Text style={styles.label}>
              {membreEnEditionId ? 'Modifier un colocataire' : 'Ajouter un colocataire'}
            </Text>
            <View style={styles.rowInput}>
              <TextInput
                style={[styles.input, styles.inputFlex]}
                placeholder="Nom complet"
                placeholderTextColor={colors.textMuted}
                value={nomMembre}
                onChangeText={setNomMembre}
                accessibilityLabel={membreEnEditionId ? 'Modifier le nom du colocataire' : 'Nom du colocataire'}
                returnKeyType="done"
                onSubmitEditing={membreEnEditionId ? handleModifierMembre : handleAjouterMembre}
              />
              <TouchableOpacity
                style={styles.boutonAjoutTexte}
                onPress={membreEnEditionId ? handleModifierMembre : handleAjouterMembre}
              >
                <Text style={styles.texteBouton}>
                  {membreEnEditionId ? 'Enregistrer' : 'Ajouter'}
                </Text>
              </TouchableOpacity>
            </View>
            {membreEnEditionId ? (
              <TouchableOpacity style={styles.boutonAnnulerEdition} onPress={annulerEditionMembre}>
                <Text style={styles.texteAnnulerEdition}>Annuler la modification</Text>
              </TouchableOpacity>
            ) : null}
          </View>

          <FlatList
            data={membres}
            keyExtractor={(item) => item.id}
            contentContainerStyle={styles.liste}
            ListEmptyComponent={
              <Text style={styles.vide}>Aucun colocataire pour le moment.</Text>
            }
            renderItem={({ item }) => (
              <View style={styles.membreItem}>
                <View style={styles.membreInfo}>
                  <Ionicons
                    name="person-circle-outline"
                    size={28}
                    color={colors.primary}
                  />
                  <Text style={styles.membreNom}>{item.nom}</Text>
                </View>
                <View style={styles.actionsMembre}>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Modifier ${item.nom}`}
                    style={styles.boutonActionMembre}
                    onPress={() => handleDemarrerEditionMembre(item)}
                  >
                    <Ionicons name="create-outline" size={20} color={colors.primary} />
                  </TouchableOpacity>
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={`Supprimer ${item.nom}`}
                    style={styles.boutonActionMembre}
                    onPress={() => handleSupprimerMembre(item.id, item.nom)}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                </View>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, width: '100%', maxWidth: 700, alignSelf: 'center', backgroundColor: colors.background, padding: spacing.md },
  flex: { flex: 1 },
  carteUser: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.primary, paddingHorizontal: spacing.lg, paddingVertical: 20, borderRadius: spacing.radiusLg, marginBottom: spacing.sm, ...shadows.button },
  labelMuted: { fontSize: 13, color: colors.primaryLight },
  nomUser: { fontSize: 22, fontWeight: '900', color: colors.white, letterSpacing: -0.5, marginTop: 2 },
  boutonDeconnexion: { width: 44, height: 44, borderRadius: spacing.radiusFull, backgroundColor: colors.surface, alignItems: 'center', justifyContent: 'center' },
  carte: { backgroundColor: colors.surface, padding: 20, borderRadius: spacing.radiusLg, marginBottom: spacing.md, ...shadows.card },
  enteteGroupe: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  nomGroupe: { flex: 1 },
  inputNomGroupe: { flex: 1, marginBottom: spacing.sm, fontSize: 18, fontWeight: '700' },
  boutonIcone: { width: 40, height: 40, borderRadius: spacing.radiusFull, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
  titre: { fontSize: 24, fontWeight: '900', color: colors.text, letterSpacing: -0.6 },
  sousTitre: { fontSize: 14, color: colors.textMuted, marginTop: 2, marginBottom: spacing.md },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text, fontSize: 15, minHeight: 50, marginBottom: spacing.md },
  rowInput: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  inputFlex: { flex: 1, minWidth: 0, marginBottom: 0 },
  bouton: { backgroundColor: colors.primary, minHeight: 52, borderRadius: spacing.radiusFull, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, ...shadows.button },
  boutonAjoutTexte: { minHeight: 50, backgroundColor: colors.primary, paddingHorizontal: 20, borderRadius: spacing.radiusFull, alignItems: 'center', justifyContent: 'center', ...shadows.button },
  boutonAnnulerEdition: { alignSelf: 'flex-end', paddingTop: 12 },
  texteAnnulerEdition: { color: colors.primary, fontSize: 13, fontWeight: '700' },
  texteBouton: { color: colors.white, fontWeight: '800', fontSize: 15 },
  erreur: { color: colors.danger, backgroundColor: colors.dangerSoft, borderRadius: 14, overflow: 'hidden', paddingHorizontal: spacing.md, paddingVertical: 12, fontSize: 13, fontWeight: '600', marginBottom: spacing.sm },
  liste: { paddingBottom: spacing.lg },
  membreItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', backgroundColor: colors.surface, paddingLeft: spacing.md, paddingRight: 12, paddingVertical: 12, borderRadius: spacing.radiusMd, marginBottom: 6, ...shadows.card },
  actionsMembre: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  boutonActionMembre: { width: 40, height: 40, borderRadius: spacing.radiusFull, backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  membreInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 },
  membreNom: { flexShrink: 1, fontSize: 16, color: colors.text, fontWeight: '700' },
  vide: { textAlign: 'center', color: colors.textMuted, marginTop: spacing.lg },
});
