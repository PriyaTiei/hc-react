// Uses the PG... settings in server/.env
const { Pool } = require('pg');
module.exports = new Pool();
