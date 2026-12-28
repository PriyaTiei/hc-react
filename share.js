// node share.js <module>  ->  share/<module>-frontend.md and -backend.md
const fs = require('fs'), path = require('path');
process.chdir(__dirname);
const name = process.argv[2];
const list = d => !fs.existsSync(d) ? [] : fs.statSync(d).isFile() ? [d] : fs.readdirSync(d).flatMap(f => list(path.join(d, f)));
if (!name || !fs.existsSync('client/src/modules/' + name)) {
  console.log('Use: node share.js ' + fs.readdirSync('client/src/modules').join(' | ')); process.exit(1);
}
const sides = {
  frontend: ['client/src/modules/' + name, 'client/src/App.jsx', 'client/src/layout', 'client/src/services', 'client/src/components'],
  backend: ['server/src/modules/' + name, 'server/src/server.js', 'server/src/shared'],
};
fs.mkdirSync('share', { recursive: true });
for (const [side, parts] of Object.entries(sides)) {
  const head = `# HC Tracker: ${name} ${side}\nStack: React 18, Node/Express, PostgreSQL. Do not redesign or change business rules without approval.\nTables hold record_key + a jsonb column "data". Give the file path of every change.\n`;
  const body = parts.flatMap(list).filter(f => /\.(jsx?|css)$/.test(f))
    .map(f => `\n## ${f.replace(/\\/g, '/')}\n\`\`\`\n${fs.readFileSync(f, 'utf8')}\n\`\`\``).join('\n');
  fs.writeFileSync(`share/${name}-${side}.md`, head + body);
}
console.log(`Created share/${name}-frontend.md and share/${name}-backend.md`);
