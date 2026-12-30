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
import { spacing } from '../../../theme/spacing';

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
            <Ionicons name="leaf" size={24} color={colors.surface} />
          </View>
          <Text style={styles.surtitre}>BIENVENUE CHEZ DAR</Text>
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
            <Ionicons name="arrow-forward" size={19} color={colors.surface} />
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
  container: { flex: 1, backgroundColor: colors.background },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xl,
    width: '100%',
    maxWidth: 520,
    alignSelf: 'center',
  },
  enTete: { alignItems: 'center', marginBottom: spacing.lg },
  logo: { width: 52, height: 52, borderRadius: 18, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  surtitre: { fontSize: 11, fontWeight: '700', letterSpacing: 1.5, color: colors.primary, marginBottom: spacing.xs },
  titre: { fontSize: 25, fontWeight: '700', color: colors.text },
  sousTitre: { fontSize: 14, color: colors.textMuted, marginTop: spacing.xs, textAlign: 'center' },
  carte: {
    backgroundColor: colors.surface,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    shadowColor: '#163C2B',
    shadowOffset: { width: 0, height: 9 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 3,
  },
  label: { fontSize: 13, fontWeight: '600', color: colors.text, marginBottom: spacing.xs },
  champLigne: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, borderWidth: 1, borderColor: colors.border, borderRadius: 13, backgroundColor: '#FBFCFB', paddingHorizontal: spacing.md, marginBottom: spacing.md },
  input: { flex: 1, minWidth: 0, paddingVertical: spacing.sm, color: colors.text, fontSize: 14 },
  bouton: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.primary, borderRadius: 14, marginTop: spacing.xs },
  texteBouton: { color: colors.surface, fontSize: 15, fontWeight: '700' },
  erreurBoite: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center', backgroundColor: '#FFF1F0', padding: spacing.sm, borderRadius: 10, marginBottom: spacing.md },
  erreur: { flex: 1, color: colors.danger, fontSize: 13 },
  separateur: { height: 1, backgroundColor: colors.border, marginTop: spacing.lg, marginBottom: spacing.md },
  lienContainer: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap' },
  lienTexte: { fontSize: 14, color: colors.textMuted },
  lienGras: { color: colors.primary, fontSize: 14, fontWeight: '700' },
});
