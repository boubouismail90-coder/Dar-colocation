const { createServer } = require('node:http');
const { randomBytes, scryptSync, timingSafeEqual } = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const fs = require('node:fs');
const path = require('node:path');

const port = Number(process.env.PORT || 3000);
const dataDirectory = path.join(__dirname, '..', 'data');
fs.mkdirSync(dataDirectory, { recursive: true });

const database = new DatabaseSync(path.join(dataDirectory, 'dar.sqlite'));
database.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS utilisateurs (
    id TEXT PRIMARY KEY NOT NULL,
    nom TEXT NOT NULL,
    email TEXT NOT NULL COLLATE NOCASE UNIQUE,
    mot_de_passe_hash TEXT NOT NULL,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
  CREATE TABLE IF NOT EXISTS sessions (
    token TEXT PRIMARY KEY NOT NULL,
    utilisateur_id TEXT NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
    date_creation TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  );
`);

const utilisateurParEmail = database.prepare(
  'SELECT id, nom, email, mot_de_passe_hash FROM utilisateurs WHERE email = ?'
);
const creerUtilisateur = database.prepare(
  'INSERT INTO utilisateurs (id, nom, email, mot_de_passe_hash) VALUES (?, ?, ?, ?)'
);
const creerSession = database.prepare(
  'INSERT INTO sessions (token, utilisateur_id) VALUES (?, ?)'
);

function envoyer(response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  });
  response.end(JSON.stringify(body));
}

function lireCorps(request) {
  return new Promise((resolve, reject) => {
    let contenu = '';
    request.setEncoding('utf8');
    request.on('data', (morceau) => {
      contenu += morceau;
      if (contenu.length > 16_384) reject(new Error('Corps de requête trop volumineux.'));
    });
    request.on('end', () => {
      try {
        resolve(contenu ? JSON.parse(contenu) : {});
      } catch {
        reject(new Error('Corps JSON invalide.'));
      }
    });
    request.on('error', reject);
  });
}

function hasherMotDePasse(motDePasse, sel = randomBytes(16).toString('hex')) {
  const derive = scryptSync(motDePasse, sel, 64).toString('hex');
  return `${sel}:${derive}`;
}

function verifierMotDePasse(motDePasse, empreinte) {
  const [sel, empreinteAttendue] = empreinte.split(':');
  const empreinteReelle = scryptSync(motDePasse, sel, 64);
  const attendue = Buffer.from(empreinteAttendue, 'hex');
  return attendue.length === empreinteReelle.length && timingSafeEqual(attendue, empreinteReelle);
}

async function traiter(request, response) {
  if (request.method === 'OPTIONS') return envoyer(response, 204, {});
  const url = new URL(request.url, `http://${request.headers.host || 'localhost'}`);

  if (request.method === 'GET' && url.pathname === '/health') {
    return envoyer(response, 200, { ok: true, service: 'dar-api', database: 'sqlite' });
  }

  if (request.method !== 'POST' || !['/auth/register', '/auth/login'].includes(url.pathname)) {
    return envoyer(response, 404, { message: 'Route introuvable.' });
  }

  let body;
  try {
    body = await lireCorps(request);
  } catch (error) {
    return envoyer(response, 400, { message: error.message });
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const motDePasse = typeof body.motDePasse === 'string' ? body.motDePasse : '';
  if (!email || !motDePasse) return envoyer(response, 400, { message: 'E-mail et mot de passe requis.' });

  if (url.pathname === '/auth/register') {
    const nom = typeof body.nom === 'string' ? body.nom.trim() : '';
    if (!nom) return envoyer(response, 400, { message: 'Le nom complet est requis.' });
    if (motDePasse.length < 8) return envoyer(response, 400, { message: 'Le mot de passe doit contenir au moins 8 caractères.' });
    if (utilisateurParEmail.get(email)) return envoyer(response, 409, { message: 'Un compte existe déjà avec cette adresse e-mail.' });

    const utilisateur = { id: randomBytes(16).toString('hex'), nom, email };
    try {
      creerUtilisateur.run(utilisateur.id, nom, email, hasherMotDePasse(motDePasse));
    } catch (error) {
      if (String(error.code).includes('CONSTRAINT')) return envoyer(response, 409, { message: 'Un compte existe déjà avec cette adresse e-mail.' });
      throw error;
    }
    const token = randomBytes(32).toString('hex');
    creerSession.run(token, utilisateur.id);
    return envoyer(response, 201, { utilisateur, token });
  }

  const compte = utilisateurParEmail.get(email);
  if (!compte || !verifierMotDePasse(motDePasse, compte.mot_de_passe_hash)) {
    return envoyer(response, 401, { message: 'Adresse e-mail ou mot de passe incorrect.' });
  }
  const token = randomBytes(32).toString('hex');
  creerSession.run(token, compte.id);
  return envoyer(response, 200, {
    utilisateur: { id: compte.id, nom: compte.nom, email: compte.email },
    token,
  });
}

const server = createServer((request, response) => {
  traiter(request, response).catch((error) => {
    console.error('Erreur API :', error);
    if (!response.headersSent) envoyer(response, 500, { message: 'Erreur interne du serveur.' });
    else response.end();
  });
});

server.listen(port, '0.0.0.0', () => {
  console.log(`Dar API démarrée sur http://0.0.0.0:${port} (SQLite)`);
});

function fermer() {
  server.close(() => {
    database.close();
    process.exit(0);
  });
}
process.on('SIGINT', fermer);
process.on('SIGTERM', fermer);
