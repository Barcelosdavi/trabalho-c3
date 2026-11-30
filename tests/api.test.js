const request = require('supertest');
const app = require('../src/app');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

beforeAll(async () => {
  await prisma.auditLog.deleteMany();
  await prisma.task.deleteMany();
  await prisma.user.deleteMany();
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('Suite Completa de Testes - Trabalho C3', () => {
  let userToken = '';
  let userRefreshToken = '';
  let adminToken = '';
  let tarefaId = '';

  test('1. Deve cadastrar usuario USER (201) sem expor senha', async () => {
    const res = await request(app)
      .post('/api/auth/registrar')
      .send({ nome: 'Davi', email: 'davi@faesa.br', senha: 'senha123', role: 'USER' });
    expect(res.statusCode).toBe(201);
    expect(res.body).not.toHaveProperty('senha');
    expect(res.body.role).toBe('USER');
  });

  test('2. Deve retornar 409 ao cadastrar email duplicado', async () => {
    const res = await request(app)
      .post('/api/auth/registrar')
      .send({ nome: 'Davi 2', email: 'davi@faesa.br', senha: 'senha123' });
    expect(res.statusCode).toBe(409);
  });

  test('3. Deve retornar 401 para login com senha incorreta', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'davi@faesa.br', senha: 'errada' });
    expect(res.statusCode).toBe(401);
  });

  test('4. Deve realizar login correto (200) e emitir tokens', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'davi@faesa.br', senha: 'senha123' });
    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('accessToken');
    expect(res.body).toHaveProperty('refreshToken');
    userToken = res.body.accessToken;
    userRefreshToken = res.body.refreshToken;
  });

  test('5. Deve bloquear rota protegida sem token (401)', async () => {
    const res = await request(app).get('/api/tarefas');
    expect(res.statusCode).toBe(401);
  });

  test('6. Deve bloquear acesso sem prefixo Bearer (401)', async () => {
    const res = await request(app).get('/api/tarefas').set('Authorization', userToken);
    expect(res.statusCode).toBe(401);
  });

  test('7. Deve bloquear USER em /api/admin/usuarios (403)', async () => {
    const res = await request(app)
      .get('/api/admin/usuarios')
      .set('Authorization', `Bearer ${userToken}`);
    expect(res.statusCode).toBe(403);
  });

  test('8. Deve criar tarefa (201) e impedir outro USER de exclui-la (403)', async () => {
    const createRes = await request(app)
      .post('/api/tarefas')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ titulo: 'Entregar Trabalho C3', descricao: 'Deploy no Render' });
    expect(createRes.statusCode).toBe(201);
    tarefaId = createRes.body.id;

    await request(app)
      .post('/api/auth/registrar')
      .send({ nome: 'Outro User', email: 'outro@faesa.br', senha: 'senha123', role: 'USER' });

    const loginOutro = await request(app)
      .post('/api/auth/login')
      .send({ email: 'outro@faesa.br', senha: 'senha123' });

    const delRes = await request(app)
      .delete(`/api/tarefas/${tarefaId}`)
      .set('Authorization', `Bearer ${loginOutro.body.accessToken}`);
    expect(delRes.statusCode).toBe(403);
  });

  test('9. Deve permitir ADMIN acessar /api/admin/usuarios e auditoria (200)', async () => {
    await request(app)
      .post('/api/auth/registrar')
      .send({ nome: 'Admin Sistema', email: 'admin@faesa.br', senha: 'senha123', role: 'ADMIN' });

    const loginAdmin = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@faesa.br', senha: 'senha123' });
    adminToken = loginAdmin.body.accessToken;

    const usersRes = await request(app)
      .get('/api/admin/usuarios')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(usersRes.statusCode).toBe(200);

    const auditRes = await request(app)
      .get('/api/admin/auditoria')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(auditRes.statusCode).toBe(200);
  });

  test('10. Deve rotacionar refreshToken e invalidar o anterior', async () => {
    const res1 = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: userRefreshToken });
    expect(res1.statusCode).toBe(200);

    const res2 = await request(app)
      .post('/api/auth/refresh')
      .send({ refreshToken: userRefreshToken });
    expect(res2.statusCode).toBe(401);
  });
});
