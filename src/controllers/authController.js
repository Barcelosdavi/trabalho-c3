const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const { PrismaClient } = require('@prisma/client');
const { registerSchema, loginSchema } = require('../validators/schemas');

const prisma = new PrismaClient();

function gerarParDeTokens(user) {
  const accessToken = jwt.sign(
    { sub: user.id, role: user.role, jti: uuidv4() },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );

  const refreshToken = jwt.sign(
    { sub: user.id, jti: uuidv4() },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );

  return { accessToken, refreshToken };
}

async function registrar(req, res) {
  const validacao = registerSchema.safeParse(req.body);
  if (!validacao.success) {
    return res.status(400).json({ erro: validacao.error.errors[0].message });
  }

  const { nome, email, senha, role } = validacao.data;

  try {
    const emailJaExiste = await prisma.user.findUnique({ where: { email } });
    if (emailJaExiste) {
      return res.status(409).json({ erro: 'Este e-mail já está cadastrado.' });
    }

    const senhaHash = await bcrypt.hash(senha, 12);

    const novoUsuario = await prisma.user.create({
      data: { nome, email, senha: senhaHash, role },
      select: { id: true, nome: true, email: true, role: true, createdAt: true }
    });

    await prisma.auditLog.create({
      data: { acao: 'CADASTRO', detalhes: `Usuário ${email} registrado como ${role}`, userId: novoUsuario.id }
    });

    return res.status(201).json(novoUsuario);
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao cadastrar usuário.' });
  }
}

async function login(req, res) {
  const validacao = loginSchema.safeParse(req.body);
  if (!validacao.success) {
    return res.status(400).json({ erro: validacao.error.errors[0].message });
  }

  const { email, senha } = validacao.data;

  try {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const senhaCorreta = await bcrypt.compare(senha, user.senha);
    if (!senhaCorreta) {
      await prisma.auditLog.create({
        data: { acao: 'LOGIN_FALHA', detalhes: `Tentativa de senha incorreta para ${email}`, userId: user.id }
      });
      return res.status(401).json({ erro: 'E-mail ou senha inválidos.' });
    }

    const tokens = gerarParDeTokens(user);

    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: tokens.refreshToken }
    });

    await prisma.auditLog.create({
      data: { acao: 'LOGIN_SUCESSO', detalhes: `Login efetuado por ${email}`, userId: user.id }
    });

    return res.status(200).json({
      usuario: { id: user.id, nome: user.nome, email: user.email, role: user.role },
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken
    });
  } catch (error) {
    return res.status(500).json({ erro: 'Erro interno ao autenticar.' });
  }
}

async function refresh(req, res) {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    return res.status(401).json({ erro: 'Refresh token é obrigatório.' });
  }

  try {
    const decoded = jwt.verify(refreshToken, process.env.JWT_REFRESH_SECRET);
    const user = await prisma.user.findUnique({ where: { id: decoded.sub } });

    if (!user || user.refreshToken !== refreshToken) {
      return res.status(401).json({ erro: 'Refresh token inválido ou já utilizado.' });
    }

    const novosTokens = gerarParDeTokens(user);
    await prisma.user.update({
      where: { id: user.id },
      data: { refreshToken: novosTokens.refreshToken }
    });

    return res.status(200).json(novosTokens);
  } catch (error) {
    return res.status(401).json({ erro: 'Refresh token expirado ou inválido.' });
  }
}

async function perfil(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.user.sub },
    select: { id: true, nome: true, email: true, role: true, createdAt: true }
  });
  if (!user) return res.status(404).json({ erro: 'Usuário não encontrado.' });
  return res.status(200).json(user);
}

module.exports = { registrar, login, refresh, perfil };
