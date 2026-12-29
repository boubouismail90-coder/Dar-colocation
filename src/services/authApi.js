import { Platform } from 'react-native';

const API_URL = (
  Platform.OS === 'web'
    ? 'http://localhost:3000'
    : process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

async function demander(route, payload) {
  let response;
  try {
    response = await fetch(`${API_URL}${route}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(`API inaccessible à ${API_URL}. Vérifie que le serveur est démarré et que l'adresse est correcte.`);
  }

  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.message || 'La requête a échoué.');
  return body;
}

export const inscrireAvecApi = (payload) => demander('/auth/register', payload);
export const connecterAvecApi = (payload) => demander('/auth/login', payload);
