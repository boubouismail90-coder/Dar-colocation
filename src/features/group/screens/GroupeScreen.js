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
import { creerGroupe, ajouterMembre, supprimerMembre } from '../groupSlice';
import { deconnecter } from '../../auth/authSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

export default function GroupeScreen() {
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);
  const groupe = useSelector((state) => state.group.groupe);

  const [nomGroupe, setNomGroupe] = useState('');
  const [nomMembre, setNomMembre] = useState('');
  const [erreur, setErreur] = useState('');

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

  const handleAjouterMembre = () => {
    const nomPropre = nomMembre.trim();
    if (!nomPropre) {
      setErreur('Veuillez entrer le nom du colocataire.');
      return;
    }

    const existe = groupe?.membres?.some(
      (m) => m.nom.toLowerCase() === nomPropre.toLowerCase()
    );
    if (existe) {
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

  const handleSupprimerMembre = (id, nom) => {
    Alert.alert(
      'Supprimer',
      `Retirer ${nom} de la colocation ?`,
      [
        { text: 'Annuler', style: 'cancel' },
        {
          text: 'Supprimer',
          style: 'destructive',
          onPress: () => dispatch(supprimerMembre(id)),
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
          onPress={() => dispatch(deconnecter())}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.danger || '#C62828'} />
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
            <Text style={styles.titre}>{groupe.nom}</Text>
            <Text style={styles.sousTitre}>
              {groupe.membres.length} colocataire(s)
            </Text>

            <View style={styles.rowInput}>
              <TextInput
                style={[styles.input, styles.inputFlex]}
                placeholder="Nom du colocataire"
                placeholderTextColor={colors.textMuted}
                value={nomMembre}
                onChangeText={setNomMembre}
              />
              <TouchableOpacity
                style={styles.boutonAjout}
                onPress={handleAjouterMembre}
              >
                <Ionicons name="add" size={24} color={colors.surface} />
              </TouchableOpacity>
            </View>
          </View>

          <FlatList
            data={groupe.membres}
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
                <TouchableOpacity
                  onPress={() => handleSupprimerMembre(item.id, item.nom)}
                >
                  <Ionicons
                    name="trash-outline"
                    size={20}
                    color={colors.danger || '#C62828'}
                  />
                </TouchableOpacity>
              </View>
            )}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.md,
  },
  flex: {
    flex: 1,
  },
  carteUser: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  labelMuted: {
    fontSize: 12,
    color: colors.textMuted,
  },
  nomUser: {
    fontSize: 16,
    fontWeight: 'bold',
    color: colors.primary,
  },
  boutonDeconnexion: {
    padding: spacing.sm,
  },
  carte: {
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 12,
    marginBottom: spacing.md,
  },
  titre: {
    fontSize: 20,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
  },
  sousTitre: {
    fontSize: 13,
    color: colors.textMuted,
    marginBottom: spacing.md,
  },
  input: {
    borderWidth: 1,
    borderColor: colors.border || '#D9D9D9',
    borderRadius: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    color: colors.text || '#1A1A1A',
  },
  rowInput: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  inputFlex: {
    flex: 1,
    marginBottom: 0,
  },
  bouton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
  },
  boutonAjout: {
    backgroundColor: colors.primary,
    padding: spacing.sm,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texteBouton: {
    color: colors.surface,
    fontWeight: 'bold',
    fontSize: 15,
  },
  erreur: {
    color: colors.danger || '#C62828',
    fontSize: 13,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  liste: {
    paddingBottom: spacing.lg,
  },
  membreItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.surface,
    padding: spacing.md,
    borderRadius: 10,
    marginBottom: spacing.sm,
  },
  membreInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  membreNom: {
    fontSize: 16,
    color: colors.text || '#1A1A1A',
    fontWeight: '500',
  },
  vide: {
    textAlign: 'center',
    color: colors.textMuted,
    marginTop: spacing.lg,
  },
});