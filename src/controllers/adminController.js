const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

async function listarUsuarios(req, res) {
  const usuarios = await prisma.user.findMany({
    select: { id: true, nome: true, email: true, role: true, createdAt: true },
    orderBy: { createdAt: 'desc' }
  });
  return res.status(200).json(usuarios);
}

async function listarAuditoria(req, res) {
  const logs = await prisma.auditLog.findMany({
    include: { user: { select: { nome: true, email: true } } },
    orderBy: { createdAt: 'desc' },
    take: 30
  });
  return res.status(200).json(logs);
}

module.exports = { listarUsuarios, listarAuditoria };
