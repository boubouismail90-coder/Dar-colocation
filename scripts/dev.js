const { spawn } = require('node:child_process');
const path = require('node:path');

const children = [];
let stopping = false;

function stop(exitCode = 0) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && !child.killed) child.kill();
  }
  process.exitCode = exitCode;
}

function lancer(processConfig) {
  const child = spawn(processConfig.command, processConfig.args, {
    cwd: path.join(__dirname, '..'),
    stdio: 'inherit',
    env: process.env,
  });
  children.push(child);

  child.on('error', (error) => {
    console.error(`${processConfig.name} could not start: ${error.message}`);
    stop(1);
  });

  child.on('exit', (code, signal) => {
    if (!stopping) {
      console.log(`${processConfig.name} stopped${signal ? ` (${signal})` : ''}.`);
      stop(code || 0);
    }
  });
}

async function demarrer() {
  let apiDejaDemarree = false;
  try {
    const response = await fetch('http://127.0.0.1:3000/health', {
      signal: AbortSignal.timeout(1000),
    });
    apiDejaDemarree = response.ok;
  } catch {
    apiDejaDemarree = false;
  }

  if (apiDejaDemarree) {
    console.log('API déjà démarrée sur http://localhost:3000.');
  } else {
    lancer({
      name: 'API',
      command: process.execPath,
      args: [path.join(__dirname, '..', 'server', 'src', 'index.js')],
    });
  }

  lancer({
    name: 'Expo Web',
    command: process.execPath,
    args: [path.join(__dirname, '..', 'node_modules', 'expo', 'bin', 'cli'), 'start', '--web'],
  });
}

process.on('SIGINT', () => stop(0));
process.on('SIGTERM', () => stop(0));
demarrer();
