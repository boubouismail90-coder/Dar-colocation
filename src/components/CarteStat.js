import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

// Petite carte du tableau de bord : une icône, un titre, un chiffre, un détail.
// Si onPress est fourni, la carte devient cliquable (ex : ouvrir un onglet).
export default function CarteStat({
  icone,
  titre,
  valeur,
  detail,
  couleur = colors.primary,
  onPress,
}) {
  return (
    <TouchableOpacity
      style={styles.carte}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.7}
      accessibilityRole={onPress ? 'button' : undefined}
    >
      <View style={styles.entete}>
        <Ionicons name={icone} size={20} color={couleur} />
        <Text style={styles.titre} numberOfLines={1}>
          {titre}
        </Text>
      </View>

      <Text style={[styles.valeur, { color: couleur }]} numberOfLines={1}>
        {valeur}
      </Text>

      {detail ? <Text style={styles.detail}>{detail}</Text> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  carte: {
    flex: 1,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  titre: {
    flex: 1,
    fontSize: 13,
    color: colors.textMuted,
  },
  valeur: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  detail: {
    fontSize: 12,
    color: colors.textMuted,
    marginTop: spacing.xs,
  },
});
