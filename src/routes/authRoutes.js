const express = require('express');
const router = express.Router();
const { registrar, login, refresh, perfil } = require('../controllers/authController');
const { autenticarToken } = require('../middlewares/authMiddleware');
const { loginLimiter } = require('../middlewares/rateLimiter');

router.post('/registrar', registrar);
router.post('/login', loginLimiter, login);
router.post('/refresh', refresh);
router.get('/perfil', autenticarToken, perfil);

module.exports = router;
