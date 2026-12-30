import { Platform } from 'react-native';

const API_URL = (
  Platform.OS === 'web'
    ? 'http://localhost:3000'
    : process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

export async function demanderApi(route, { token, method = 'GET', body } = {}) {
  const response = await fetch(`${API_URL}${route}`, {
    method,
    headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
  const resultat = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(resultat.message || `Erreur API (${response.status}).`);
  return resultat;
}
