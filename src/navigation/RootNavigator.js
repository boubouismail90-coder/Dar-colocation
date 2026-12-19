import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const Tab = createBottomTabNavigator();

// Écran temporaire réutilisable en attendant que chaque membre code son module
function EcranEnAttente({ route }) {
  return (
    <View style={styles.container}>
      <Text style={styles.titre}>{route.name}</Text>
      <Text style={styles.sousTitre}>
        Module prêt à être développé dans src/features/
      </Text>
    </View>
  );
}

// Associe chaque nom d'onglet à son icône Ionicons (active / inactive)
const ICONES_ONGLETS = {
  Accueil: { active: 'home', inactive: 'home-outline' },
  Dépenses: { active: 'wallet', inactive: 'wallet-outline' },
  Ménage: { active: 'sparkles', inactive: 'sparkles-outline' },
  Courses: { active: 'cart', inactive: 'cart-outline' },
  Groupe: { active: 'people', inactive: 'people-outline' },
};

export default function RootNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={({ route }) => ({
          headerStyle: { backgroundColor: colors.primary },
          headerTintColor: colors.surface,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: { backgroundColor: colors.surface },
          tabBarIcon: ({ focused, color, size }) => {
            const icone = ICONES_ONGLETS[route.name];
            const nomIcone = focused ? icone.active : icone.inactive;
            return <Ionicons name={nomIcone} size={size} color={color} />;
          },
        })}
      >
        <Tab.Screen name="Accueil" component={EcranEnAttente} />
        <Tab.Screen name="Dépenses" component={EcranEnAttente} />
        <Tab.Screen name="Ménage" component={EcranEnAttente} />
        <Tab.Screen name="Courses" component={EcranEnAttente} />
        <Tab.Screen name="Groupe" component={EcranEnAttente} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  titre: {
    fontSize: 22,
    fontWeight: 'bold',
    color: colors.primary,
    marginBottom: spacing.sm,
  },
  sousTitre: {
    fontSize: 14,
    color: colors.textMuted,
    textAlign: 'center',
  },
});