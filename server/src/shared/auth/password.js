const crypto = require('crypto');
// Same method as the old app, so existing passwords keep working.
exports.hashPassword = (p, salt) => crypto.pbkdf2Sync(p, Buffer.from(salt, 'hex'), 150000, 32, 'sha256').toString('hex');
exports.sha = s => crypto.createHash('sha256').update(s).digest('hex');
exports.newToken = () => crypto.randomBytes(32).toString('hex');
