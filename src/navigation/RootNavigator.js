import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSelector } from 'react-redux';
import { Ionicons } from '@expo/vector-icons';
import ConnexionScreen from '../features/auth/screens/ConnexionScreen';
import InscriptionScreen from '../features/auth/screens/InscriptionScreen';
import GroupeScreen from '../features/group/screens/GroupeScreen';
import CoursesScreen from '../features/shopping/screens/CoursesScreen';
import FrigoScreen from '../features/shopping/screens/FrigoScreen';
import { colors } from '../theme/colors';
import { spacing } from '../theme/spacing';

const Tab = createBottomTabNavigator();
const AuthStack = createNativeStackNavigator();
const CoursesStack = createNativeStackNavigator();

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

function AuthNavigator() {
  return (
    <AuthStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
      }}
    >
      <AuthStack.Screen
        name="Connexion"
        component={ConnexionScreen}
        options={{ title: 'Connexion' }}
      />
      <AuthStack.Screen
        name="Inscription"
        component={InscriptionScreen}
        options={{ title: 'Inscription' }}
      />
    </AuthStack.Navigator>
  );
}

function CoursesNavigator() {
  return (
    <CoursesStack.Navigator
      screenOptions={{
        headerStyle: { backgroundColor: colors.primary },
        headerTintColor: colors.surface,
      }}
    >
      <CoursesStack.Screen
        name="ListeCourses"
        component={CoursesScreen}
        options={{ title: 'Courses' }}
      />
      <CoursesStack.Screen
        name="Frigo"
        component={FrigoScreen}
        options={{ title: 'Frigo' }}
      />
    </CoursesStack.Navigator>
  );
}

function MainTabsNavigator() {
  return (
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
      <Tab.Screen
        name="Courses"
        component={CoursesNavigator}
        options={{ headerShown: false }}
      />
      <Tab.Screen name="Groupe" component={GroupeScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const utilisateur = useSelector((state) => state.auth.utilisateur);

  return (
    <NavigationContainer>
      {utilisateur ? <MainTabsNavigator /> : <AuthNavigator />}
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