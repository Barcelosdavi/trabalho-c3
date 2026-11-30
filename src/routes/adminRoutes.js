const express = require('express');
const router = express.Router();
const { listarUsuarios, listarAuditoria } = require('../controllers/adminController');
const { autenticarToken, apenasAdmin } = require('../middlewares/authMiddleware');

router.use(autenticarToken, apenasAdmin);
router.get('/usuarios', listarUsuarios);
router.get('/auditoria', listarAuditoria);

module.exports = router;
