import React from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import AuthBrandPanel from './AuthBrandPanel';
import { colors } from '../../../theme/colors';
import { spacing } from '../../../theme/spacing';
import { shadows } from '../../../theme/shadows';

export const AUTH_LARGE_BREAKPOINT = 500;
export const AUTH_COMPACT_LIMIT = 1040;
const CHEVAUCHEMENT = 26;
const CHEVAUCHEMENT_MOBILE = 24;

export default function AuthShell({ children }) {
  const { width } = useWindowDimensions();
  const estLarge = width >= AUTH_LARGE_BREAKPOINT;
  const estCompact = estLarge && width < AUTH_COMPACT_LIMIT;
  const largeurCadre = Math.min(1160, width - 56);
  const largeurPanneau = estCompact
    ? Math.min(420, Math.max(180, Math.round(largeurCadre * 0.36)))
    : Math.min(466, Math.max(380, Math.round(width * 0.4)));

  return (
    <View style={[styles.page, estLarge && styles.pageLarge]}>
      <View pointerEvents="none" style={styles.circleTopLeftPale} />
      <View pointerEvents="none" style={styles.circleTopLeftBlue} />
      <View pointerEvents="none" style={styles.circleBottomRightBlue} />
      <View pointerEvents="none" style={styles.circleBottomRightPale} />

      {estLarge ? (
        <View style={[styles.frame, styles.frameLarge]}>
          <AuthBrandPanel compact={estCompact} style={{ width: largeurPanneau + CHEVAUCHEMENT }} />
          <KeyboardAvoidingView
            style={[styles.pane, styles.paneLarge]}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          >
            <ScrollView
              style={styles.scroll}
              contentContainerStyle={[
                styles.scrollContent,
                estCompact ? styles.scrollContentCompact : styles.scrollContentLarge,
              ]}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <View style={styles.panel}>{children}</View>
            </ScrollView>
          </KeyboardAvoidingView>
        </View>
      ) : (
        <KeyboardAvoidingView
          style={styles.pane}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            style={styles.scroll}
            contentContainerStyle={styles.scrollContentMobile}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <AuthBrandPanel mobile />
            <View style={styles.sheetMobile}>
              <View style={styles.panelMobile}>{children}</View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: '#EAF1FE', overflow: 'hidden' },
  pageLarge: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  circleTopLeftPale: {
    position: 'absolute',
    top: -150,
    left: 90,
    width: 400,
    height: 400,
    borderRadius: 200,
    backgroundColor: '#DCE9FF',
  },
  circleTopLeftBlue: {
    position: 'absolute',
    top: -170,
    left: -160,
    width: 360,
    height: 360,
    borderRadius: 180,
    backgroundColor: '#8AB0F7',
  },
  circleBottomRightBlue: {
    position: 'absolute',
    bottom: -190,
    right: -160,
    width: 420,
    height: 420,
    borderRadius: 210,
    backgroundColor: '#8AB0F7',
  },
  circleBottomRightPale: {
    position: 'absolute',
    bottom: -70,
    right: 150,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: '#DCE9FF',
  },
  frame: { width: '100%' },
  frameLarge: {
    flex: 1,
    flexDirection: 'row',
    width: '100%',
    maxWidth: 1160,
    maxHeight: 800,
    borderRadius: 28,
    overflow: 'hidden',
    backgroundColor: colors.surface,
    ...shadows.floating,
  },
  pane: { flex: 1 },
  paneLarge: {
    backgroundColor: colors.surface,
    marginLeft: -CHEVAUCHEMENT,
    borderTopLeftRadius: 28,
    borderBottomLeftRadius: 28,
  },
  scroll: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContentLarge: { paddingHorizontal: 44, paddingVertical: 34 },
  scrollContentCompact: { paddingHorizontal: 20, paddingVertical: 20 },
  scrollContentMobile: { flexGrow: 1 },
  panel: { width: '100%', maxWidth: 560 },
  sheetMobile: {
    flexGrow: 1,
    marginTop: -CHEVAUCHEMENT_MOBILE,
    backgroundColor: colors.surface,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 20,
    paddingTop: 26,
    paddingBottom: spacing.xl,
  },
  panelMobile: { width: '100%', maxWidth: 440, alignSelf: 'center' },
});
