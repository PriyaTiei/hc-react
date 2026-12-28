const router = require('express').Router();
const c = require('./controller');
const { needMenu } = require('../../shared/middleware/authMiddleware');
for (const name of ['meta', 'overview', 'monthly', 'report']) router.get('/' + name, needMenu('dashboard'), c[name]);
module.exports = router;
