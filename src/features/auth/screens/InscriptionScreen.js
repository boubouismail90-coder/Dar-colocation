import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { inscrire } from '../authSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

export default function InscriptionScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateurs = useSelector((state) => state.auth.utilisateurs || []);

  const [nom, setNom] = useState('');
  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [erreur, setErreur] = useState('');

  const handleInscription = () => {
    const nomPropre = nom.trim();
    const emailPropre = email.trim().toLowerCase();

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

    const dejaExistant = utilisateurs.some((u) => u.email === emailPropre);
    if (dejaExistant) {
      setErreur('Un compte existe déjà avec cet email.');
      return;
    }

    setErreur('');
    dispatch(
      inscrire({
        id: Date.now().toString(),
        nom: nomPropre,
        email: emailPropre,
        motDePasse,
      })
    );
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
        <View style={styles.carte}>
          <Text style={styles.titre}>Créer un compte</Text>
          <Text style={styles.sousTitre}>
            Rejoins ou crée ta colocation sur Dar
          </Text>

          {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

          <Text style={styles.label}>Nom complet</Text>
          <TextInput
            style={styles.input}
            placeholder="Ex: Ismail Boubou"
            placeholderTextColor={colors.textMuted}
            value={nom}
            onChangeText={setNom}
          />

          <Text style={styles.label}>Email</Text>
          <TextInput
            style={styles.input}
            placeholder="exemple@email.com"
            placeholderTextColor={colors.textMuted}
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
          />

          <Text style={styles.label}>Mot de passe</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            value={motDePasse}
            onChangeText={setMotDePasse}
            secureTextEntry
          />

          <Text style={styles.label}>Confirmer le mot de passe</Text>
          <TextInput
            style={styles.input}
            placeholder="••••••••"
            placeholderTextColor={colors.textMuted}
            value={confirmation}
            onChangeText={setConfirmation}
            secureTextEntry
          />

          <TouchableOpacity style={styles.bouton} onPress={handleInscription}>
            <Text style={styles.texteBouton}>S’inscrire</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.lienContainer}
            onPress={() => navigation?.navigate('Connexion')}
          >
            <Text style={styles.lienTexte}>
              Déjà un compte ? <Text style={styles.lienGras}>Se connecter</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: spacing.lg,
  },
  carte: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    padding: spacing.lg,
    elevation: 2,
  },
  titre: {
    fontSize: 24,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.xs,
    textAlign: 'center',
  },
  sousTitre: {
    fontSize: 14,
    color: colors.textMuted,
    marginBottom: spacing.lg,
    textAlign: 'center',
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text || '#1A1A1A',
    marginBottom: spacing.xs,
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
  erreur: {
    color: colors.danger || '#C62828',
    fontSize: 13,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  bouton: {
    backgroundColor: colors.primary,
    paddingVertical: spacing.md,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  texteBouton: {
    color: colors.surface,
    fontSize: 16,
    fontWeight: 'bold',
  },
  lienContainer: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  lienTexte: {
    fontSize: 14,
    color: colors.textMuted,
  },
  lienGras: {
    color: colors.primary,
    fontWeight: 'bold',
  },
});