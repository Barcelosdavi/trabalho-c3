const express = require('express');
const router = express.Router();
const { listarTarefas, criarTarefa, atualizarTarefa, excluirTarefa } = require('../controllers/taskController');
const { autenticarToken } = require('../middlewares/authMiddleware');

router.use(autenticarToken);
router.get('/', listarTarefas);
router.post('/', criarTarefa);
router.put('/:id', atualizarTarefa);
router.delete('/:id', excluirTarefa);

module.exports = router;
