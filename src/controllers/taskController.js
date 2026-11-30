const { PrismaClient } = require('@prisma/client');
const { taskSchema } = require('../validators/schemas');
const prisma = new PrismaClient();

async function listarTarefas(req, res) {
  const filtro = req.user.role === 'ADMIN' ? {} : { userId: req.user.sub };
  const tarefas = await prisma.task.findMany({
    where: filtro,
    include: { user: { select: { nome: true, email: true } } },
    orderBy: { createdAt: 'desc' }
  });
  return res.status(200).json(tarefas);
}

async function criarTarefa(req, res) {
  const validacao = taskSchema.safeParse(req.body);
  if (!validacao.success) {
    return res.status(400).json({ erro: validacao.error.errors[0].message });
  }

  const { titulo, descricao } = validacao.data;
  const tarefa = await prisma.task.create({
    data: { titulo, descricao, userId: req.user.sub }
  });

  return res.status(201).json(tarefa);
}

async function atualizarTarefa(req, res) {
  const { id } = req.params;
  const tarefa = await prisma.task.findUnique({ where: { id } });

  if (!tarefa) {
    return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  }

  if (req.user.role !== 'ADMIN' && tarefa.userId !== req.user.sub) {
    return res.status(403).json({ erro: 'Sem permissão para alterar tarefa de outro usuário.' });
  }

  const { titulo, descricao, concluida } = req.body;
  const atualizada = await prisma.task.update({
    where: { id },
    data: {
      titulo: titulo !== undefined ? titulo : tarefa.titulo,
      descricao: descricao !== undefined ? descricao : tarefa.descricao,
      concluida: concluida !== undefined ? concluida : tarefa.concluida
    }
  });

  return res.status(200).json(atualizada);
}

async function excluirTarefa(req, res) {
  const { id } = req.params;
  const tarefa = await prisma.task.findUnique({ where: { id } });

  if (!tarefa) {
    return res.status(404).json({ erro: 'Tarefa não encontrada.' });
  }

  if (req.user.role !== 'ADMIN' && tarefa.userId !== req.user.sub) {
    return res.status(403).json({ erro: 'Sem permissão para excluir tarefa de outro usuário.' });
  }

  await prisma.task.delete({ where: { id } });
  return res.status(204).send();
}

module.exports = { listarTarefas, criarTarefa, atualizarTarefa, excluirTarefa };
