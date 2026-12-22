import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { connecter } from '../authSlice';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';

const TABLEAU_VIDE = [];

export default function ConnexionScreen({ navigation }) {
  const dispatch = useDispatch();
  const utilisateurs = useSelector(
    (state) => state.auth.utilisateurs ?? TABLEAU_VIDE
  );

  const [email, setEmail] = useState('');
  const [motDePasse, setMotDePasse] = useState('');
  const [erreur, setErreur] = useState('');

  const handleConnexion = () => {
    const emailPropre = email.trim().toLowerCase();

    if (!emailPropre || !motDePasse.trim()) {
      setErreur('Veuillez remplir tous les champs.');
      return;
    }

    const utilisateurTrouve = utilisateurs.find(
      (u) => u.email === emailPropre && u.motDePasse === motDePasse
    );

    if (!utilisateurTrouve) {
      setErreur('Email ou mot de passe incorrect.');
      return;
    }

    setErreur('');
    dispatch(connecter(utilisateurTrouve));
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={styles.carte}>
        <Text style={styles.titre}>Bienvenue sur Dar</Text>
        <Text style={styles.sousTitre}>
          Connecte-toi pour accéder à ta colocation
        </Text>

        {erreur ? <Text style={styles.erreur}>{erreur}</Text> : null}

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

        <TouchableOpacity style={styles.bouton} onPress={handleConnexion}>
          <Text style={styles.texteBouton}>Se connecter</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.lienContainer}
          onPress={() => navigation?.navigate('Inscription')}
        >
          <Text style={styles.lienTexte}>
            Pas encore de compte ? <Text style={styles.lienGras}>S’inscrire</Text>
          </Text>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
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