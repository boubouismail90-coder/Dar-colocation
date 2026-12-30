import React, { useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { ajouterAnnonce } from '../announcementsSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

const TITRE_MAX = 60;
const MESSAGE_MAX = 300;

export default function AjouterAnnonceScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateur = useSelector((state) => state.auth.utilisateur);

  const [titre, setTitre] = useState('');
  const [message, setMessage] = useState('');
  const [erreur, setErreur] = useState('');

  const handlePublier = () => {
    // 1. On vérifie que les deux champs sont remplis
    if (!titre.trim()) {
      setErreur('Veuillez entrer un titre.');
      return;
    }
    if (!message.trim()) {
      setErreur('Veuillez entrer un message.');
      return;
    }

    // 2. On envoie l'annonce dans Redux
    dispatch(
      ajouterAnnonce({
        id: Date.now().toString(),
        titre,
        message,
        auteurId: utilisateur?.id,
        auteurNom: utilisateur?.nom,
        date: new Date().toISOString(),
      })
    );

    // 3. On revient à l'accueil
    navigation.goBack();
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.contenu}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={styles.label}>Titre</Text>
        <TextInput
          style={styles.input}
          placeholder="Ex : Coupure d'eau demain"
          placeholderTextColor={colors.textMuted}
          value={titre}
          onChangeText={setTitre}
          maxLength={TITRE_MAX}
        />

        <Text style={styles.label}>Message</Text>
        <TextInput
          style={[styles.input, styles.inputMessage]}
          placeholder="Écris ton annonce pour les colocataires"
          placeholderTextColor={colors.textMuted}
          value={message}
          onChangeText={setMessage}
          maxLength={MESSAGE_MAX}
          multiline
        />
        <Text style={styles.compteur}>
          {message.length}/{MESSAGE_MAX}
        </Text>

        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

        <TouchableOpacity
          style={styles.bouton}
          onPress={handlePublier}
          accessibilityRole="button"
        >
          <Text style={styles.texteBouton}>Publier l'annonce</Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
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
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
    marginBottom: spacing.xs,
  },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusSm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    marginBottom: spacing.md,
    fontSize: 15,
    color: colors.text,
  },
  inputMessage: {
    minHeight: 120,
    textAlignVertical: 'top',
    marginBottom: spacing.xs,
  },
  compteur: {
    fontSize: 12,
    color: colors.textMuted,
    textAlign: 'right',
    marginBottom: spacing.md,
  },
  erreur: {
    fontSize: 13,
    color: colors.danger,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
  bouton: {
    backgroundColor: colors.primary,
    borderRadius: spacing.radiusSm,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  texteBouton: {
    color: colors.surface,
    fontSize: 15,
    fontWeight: 'bold',
  },
});
