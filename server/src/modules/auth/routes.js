const router = require('express').Router();
const c = require('./controller');
const { needLogin } = require('../../shared/middleware/authMiddleware');
router.post('/login', c.login);
router.post('/logout', needLogin, c.logout);
router.get('/me', needLogin, c.me);
module.exports = router;
