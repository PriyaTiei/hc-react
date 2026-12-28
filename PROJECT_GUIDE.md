# HC Tracker: project guide
React (client/) + Node.js and Express (server/) + PostgreSQL.

## Run
1. In `server`: copy `.env.example` to `.env` and fill in the database details.
2. In `client`: `npm install`, then `npm run build`.
3. In `server`: `npm install`, then `npm start`.
4. Open http://localhost:4100

After changing `client`: build again. After changing `server` or `.env`: restart.

## Folders
- `client/src/modules/<menu>`: screens. `components`: shared parts. `layout`: left menu.
- `server/src/modules/<menu>`: APIs and rules. `shared`: database, login, common rules.

## Useful commands
- New Admin or forgotten password (in `server`): `npm run create-admin -- ID "Name" "Password"`
- Share a module with an AI (main folder): `node share.js dashboard`. Never send `.env` or data.

## Hosting
Needs Node.js 22+ and PostgreSQL. Set `HOST=0.0.0.0` in `.env`, open the port, run `npm start` as a service, and use HTTPS.
Back up the database before any change.
