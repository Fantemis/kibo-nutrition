'use strict';
// Valeur configurable pour exécuter plusieurs suites locales en parallèle.
const port = Number(process.env.KIBO_TEST_PORT ?? 4173);
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('KIBO_TEST_PORT doit être un port TCP valide');
}
module.exports = { port, origin: 'https://127.0.0.1:' + port };
