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
import { normaliserEmail } from '../authSlice';
import { creerCompteAvecSession } from '../../../store/accountSession';
import { colors } from '../../../theme/colors';
import { shadows, spacing } from '../../../theme/spacing';

function Champ({ icone, ...props }) {
  return (
    <View style={styles.champLigne}>
      <Ionicons name={icone} size={19} color={colors.textMuted} />
      <TextInput
        style={styles.input}
        placeholderTextColor={colors.textMuted}
        {...props}
      />
    </View>
  );
}

export default function InscriptionScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateurs = useSelector((state) => state.auth.utilisateurs || []);
  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');

  const handleInscription = async () => {
    const nomPropre = nom.trim();
    const emailPropre = normaliserEmail(email);
    if (!nomPropre || !emailPropre || !motDePasse || !confirmation) {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }
    if (motDePasse.length < 4) {
      setErreur('Le mot de passe doit contenir au moins 4 caractères.');
      return;
    }
    if (motDePasse !== confirmation) {
      setErreur('Les mots de passe ne correspondent pas.');
      return;
    }
    if (utilisateurs.some((u) => normaliserEmail(u.email) === emailPropre)) {
      setErreur('Un compte existe déjà avec cet email.');
      return;
    }
    setErreur('');
    const identifiant = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      await dispatch(creerCompteAvecSession({
        id: identifiant,
        nom: nomPropre,
        email: emailPropre,
        motDePasse,
      }));
    } catch (erreurInscription) {
      setErreur(erreurInscription.message || 'Le compte n’a pas pu être créé.');
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.enTete}>
          <View style={styles.logo}>
            <Ionicons name="home" size={24} color={colors.primaryDark} />
          </View>
          <Text style={styles.titre}>Crée ton espace</Text>
          <Text style={styles.sousTitre}>Organise ta colocation avec tes proches.</Text>
        </View>

        <View style={styles.carte}>
          {erreur ? (
            <View style={styles.erreurBoite}>
              <Ionicons name="alert-circle-outline" size={18} color={colors.danger} />
              <Text style={styles.erreur}>{erreur}</Text>
            </View>
          ) : null}

          <Text style={styles.label}>Nom complet</Text>
          <Champ
            icone="person-outline"
            placeholder="Ex. Ismail Boubou"
            value={nom}
            onChangeText={setNom}
            autoCapitalize="words"
            autoComplete="name"
          />

          <Text style={styles.label}>Adresse e-mail</Text>
          <Champ
            icone="mail-outline"
            placeholder="exemple@email.com"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
          />

          <Text style={styles.label}>Mot de passe</Text>
          <Champ
            icone="lock-closed-outline"
            placeholder="4 caractères minimum"
            value={motDePasse}
            onChangeText={setMotDePasse}
            secureTextEntry
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <Champ
            icone="shield-checkmark-outline"
            placeholder="Saisis à nouveau le mot de passe"
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry
            autoComplete="new-password"
            autoCapitalize="none"
            autoCorrect={false}
            onSubmitEditing={handleInscription}
            returnKeyType="done"
          />

          <TouchableOpacity
            accessibilityRole="button"
            style={styles.bouton}
            onPress={handleInscription}
            activeOpacity={0.85}
          >
            <Text style={styles.texteBouton}>Créer mon compte</Text>
            <Ionicons name="arrow-forward" size={19} color={colors.primaryDark} />
          </TouchableOpacity>

          <View style={styles.separateur} />
          <TouchableOpacity
            accessibilityRole="button"
            style={styles.lienContainer}
            onPress={() => navigation?.navigate('Connexion')}
          >
            <Text style={styles.lienTexte}>Tu as déjà un compte ? </Text>
            <Text style={styles.lienGras}>Se connecter</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.primary },
  scrollContent: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 480, alignSelf: 'center', paddingHorizontal: spacing.md, paddingTop: 64, paddingBottom: spacing.xl },
  enTete: { marginBottom: spacing.lg, paddingHorizontal: spacing.sm },
  logo: { width: 52, height: 52, borderRadius: 16, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md, ...shadows.button },
  titre: { fontSize: 34, fontWeight: '900', color: colors.white, letterSpacing: -1 },
  sousTitre: { fontSize: 15, color: colors.primaryLight, marginTop: spacing.xs },
  carte: { backgroundColor: colors.surface, borderRadius: spacing.radiusXl, padding: spacing.lg, ...shadows.card },

  label: { fontSize: 13, fontWeight: '700', color: colors.text, marginBottom: 6 },
  champLigne: { minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1.5, borderColor: colors.border, borderRadius: 14, backgroundColor: colors.surfaceAlt, paddingHorizontal: spacing.md, marginBottom: spacing.md },
  input: { flex: 1, minWidth: 0, paddingVertical: spacing.sm, color: colors.text, fontSize: 15 },
  bouton: { minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.accent, borderRadius: spacing.radiusFull, marginTop: spacing.sm, ...shadows.button },
  texteBouton: { color: colors.primaryDark, fontSize: 16, fontWeight: '800' },
  erreurBoite: { flexDirection: 'row', gap: spacing.sm, alignItems: 'center', backgroundColor: colors.dangerSoft, paddingHorizontal: spacing.md, paddingVertical: 12, borderRadius: 14, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13, fontWeight: '600' },
  separateur: { height: 0, marginTop: spacing.md },
  lienContainer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', paddingVertical: spacing.sm },
  lienTexte: { fontSize: 14, color: colors.textMuted },
  lienGras: { color: colors.primary, fontSize: 14, fontWeight: '800' },
});
