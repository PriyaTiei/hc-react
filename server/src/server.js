const path = require('path');
const express = require('express');
const { init } = require('./shared/db/tables');
const app = express();
app.use(express.json({ limit: '20mb' }));
for (const name of ['auth', 'dashboard', 'ideal-plan', 'mp-budget', 'relieve-recruit', 'admin']) app.use('/api/' + name, require(`./modules/${name}/routes`));
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found.' }));
const dist = path.join(__dirname, '../../client/dist');
app.use(express.static(dist));
app.get('*', (req, res) => res.sendFile(path.join(dist, 'index.html')));
app.use(require('./shared/middleware/errorHandler'));

const port = Number(process.env.PORT || 4100);
// Creates any missing tables (existing data is not touched), then starts.
init()
  .then(() => app.listen(port, process.env.HOST || '127.0.0.1', () => console.log(`HC Tracker is running on port ${port}: http://localhost:${port}`)))
  .catch(e => { console.error('Cannot connect to the database:', e.message); process.exit(1); });
