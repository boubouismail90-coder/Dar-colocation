import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
    const titrePropre = titre.trim();
    const messagePropre = message.trim();
    if (!titrePropre) {
      setErreur('Ajoute un titre à ton annonce.');
      return;
    }
    if (!messagePropre) {
      setErreur('Écris un message pour tes colocataires.');
      return;
    }

    dispatch(ajouterAnnonce({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      titre: titrePropre,
      message: messagePropre,
      auteurId: utilisateur?.id,
      auteurNom: utilisateur?.nom,
      date: new Date().toISOString(),
    }));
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
        <View style={styles.intro}>
          <View style={styles.iconeIntro}>
            <Ionicons name="megaphone-outline" size={23} color={colors.primary} />
          </View>
          <Text style={styles.titrePage}>Nouvelle annonce</Text>
          <Text style={styles.sousTitre}>Partage une information avec toute ta colocation.</Text>
        </View>

        <View style={styles.carteFormulaire}>
          <Text style={styles.label}>Titre</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex. Coupure d’eau demain"
            placeholderTextColor={colors.textMuted}
            value={titre}
            onChangeText={(valeur) => { setTitre(valeur); setErreur(''); }}
            maxLength={TITRE_MAX}
            returnKeyType="next"
          />
          <Text style={styles.compteur}>{titre.length}/{TITRE_MAX}</Text>

          <Text style={styles.label}>Message</Text>
          <TextInput
            style={[styles.input, styles.inputMessage]}
            placeholder="Écris ton annonce pour les colocataires…"
            placeholderTextColor={colors.textMuted}
            value={message}
            onChangeText={(valeur) => { setMessage(valeur); setErreur(''); }}
            maxLength={MESSAGE_MAX}
            multiline
            textAlignVertical="top"
          />
          <Text style={styles.compteur}>{message.length}/{MESSAGE_MAX}</Text>

          {erreur ? (
            <View style={styles.erreurLigne}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.erreur}>{erreur}</Text>
            </View>
          ) : null}

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.bouton}
            onPress={handlePublier}
            activeOpacity={0.84}
          >
            <Ionicons name="paper-plane-outline" size={18} color={colors.surface} />
            <Text style={styles.texteBouton}>Publier l’annonce</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  contenu: { width: '100%', maxWidth: 600, alignSelf: 'center', padding: spacing.md, paddingBottom: spacing.xl },
  intro: { alignItems: 'center', marginVertical: spacing.lg },
  iconeIntro: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  titrePage: { fontSize: 22, fontWeight: '700', color: colors.text },
  sousTitre: { color: colors.textMuted, fontSize: 13, textAlign: 'center', marginTop: spacing.xs },
  carteFormulaire: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border, borderRadius: 20, padding: spacing.lg },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: spacing.xs },
  input: { minHeight: 48, backgroundColor: '#FBFCFB', borderWidth: 1, borderColor: colors.border, borderRadius: 12, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text, fontSize: 14 },
  inputMessage: { minHeight: 150, paddingTop: spacing.md },
  compteur: { color: colors.textMuted, textAlign: 'right', fontSize: 11, marginTop: spacing.xs, marginBottom: spacing.md },
  erreurLigne: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: '#FFF1F0', borderRadius: 10, padding: spacing.sm, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13 },
  bouton: { minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: 13, marginTop: spacing.xs },
  texteBouton: { color: colors.surface, fontSize: 15, fontWeight: '700' },
});
