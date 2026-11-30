const { z } = require('zod');

const registerSchema = z.object({
  nome: z.string().min(2, 'Nome deve ter pelo menos 2 caracteres'),
  email: z.string().email('Formato de e-mail inválido'),
  senha: z.string().min(6, 'A senha deve ter pelo menos 6 caracteres'),
  role: z.enum(['USER', 'ADMIN']).optional().default('USER')
});

const loginSchema = z.object({
  email: z.string().email('Formato de e-mail inválido'),
  senha: z.string().min(1, 'Senha é obrigatória')
});

const taskSchema = z.object({
  titulo: z.string().min(1, 'Título é obrigatório').max(120),
  descricao: z.string().max(500).optional().default(''),
  concluida: z.boolean().optional()
});

module.exports = { registerSchema, loginSchema, taskSchema };
