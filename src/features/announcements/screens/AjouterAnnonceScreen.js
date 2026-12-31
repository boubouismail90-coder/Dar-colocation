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
import { shadows, spacing } from '../../../theme/spacing';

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
            <Ionicons name="megaphone-outline" size={23} color={colors.primaryDark} />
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
  intro: { marginTop: spacing.sm, marginBottom: spacing.lg, paddingHorizontal: spacing.xs },
  iconeIntro: { width: 48, height: 48, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: 12, ...shadows.button },
  titrePage: { fontSize: 28, fontWeight: '900', color: colors.text, letterSpacing: -0.8 },
  sousTitre: { color: colors.textMuted, fontSize: 14, marginTop: spacing.xs },
  carteFormulaire: { backgroundColor: colors.surface, borderRadius: spacing.radiusLg, padding: spacing.lg, ...shadows.card },
  label: { color: colors.text, fontSize: 13, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text, fontSize: 15, minHeight: 50 },
  inputMessage: { minHeight: 150, paddingTop: spacing.md },
  compteur: { color: colors.textMuted, textAlign: 'right', fontSize: 12, marginTop: spacing.xs, marginBottom: spacing.md },
  erreurLigne: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.dangerSoft, borderRadius: 14, paddingHorizontal: spacing.md, paddingVertical: 12, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13, fontWeight: '600' },
  bouton: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: spacing.radiusFull, ...shadows.button },
  texteBouton: { color: colors.white, fontSize: 16, fontWeight: '800' },
});
