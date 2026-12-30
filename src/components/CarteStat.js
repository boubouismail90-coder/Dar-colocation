import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { shadows, spacing } from '../theme/spacing';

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
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={`${titre}: ${valeur}, ${detail}`}
      style={styles.carte}
      onPress={onPress}
      disabled={!onPress}
      activeOpacity={0.8}
    >
      <View style={styles.entete}>
        <View style={[styles.iconeBadge, { backgroundColor: `${couleur}18` }]}>
          <Ionicons name={icone} size={18} color={couleur} />
        </View>
        <Text style={styles.titre} numberOfLines={1}>{titre}</Text>
      </View>
      <Text style={[styles.valeur, { color: couleur }]} numberOfLines={1}>{valeur}</Text>
      {detail ? <Text style={styles.detail} numberOfLines={1}>{detail}</Text> : null}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  carte: {
    flex: 1,
    minWidth: 0,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: spacing.radiusMd,
    padding: spacing.md,
    ...shadows.card,
  },
  entete: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  iconeBadge: {
    width: 34,
    height: 34,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titre: { flex: 1, fontSize: 13, fontWeight: '600', color: colors.textMuted },
  valeur: { fontSize: 22, fontWeight: '800', letterSpacing: -0.3 },
  detail: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
});
