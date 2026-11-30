const API = '/api';

const authSection = document.getElementById('auth-section');
const dashboardSection = document.getElementById('dashboard-section');
const userInfo = document.getElementById('user-info');
const userBadge = document.getElementById('user-badge');
const authMsg = document.getElementById('auth-msg');
const adminPanel = document.getElementById('admin-panel');

document.getElementById('tab-login').onclick = () => {
  document.getElementById('login-form').classList.remove('hidden');
  document.getElementById('register-form').classList.add('hidden');
  document.getElementById('tab-login').classList.add('active');
  document.getElementById('tab-register').classList.remove('active');
  authMsg.textContent = '';
};

document.getElementById('tab-register').onclick = () => {
  document.getElementById('register-form').classList.remove('hidden');
  document.getElementById('login-form').classList.add('hidden');
  document.getElementById('tab-register').classList.add('active');
  document.getElementById('tab-login').classList.remove('active');
  authMsg.textContent = '';
};

async function authFetch(endpoint, options = {}) {
  const token = localStorage.getItem('accessToken');
  options.headers = {
    ...options.headers,
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  };

  let res = await fetch(`${API}${endpoint}`, options);

  if (res.status === 401 && localStorage.getItem('refreshToken')) {
    const refreshRes = await fetch(`${API}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') })
    });

    if (refreshRes.ok) {
      const novos = await refreshRes.json();
      localStorage.setItem('accessToken', novos.accessToken);
      localStorage.setItem('refreshToken', novos.refreshToken);
      options.headers['Authorization'] = `Bearer ${novos.accessToken}`;
      res = await fetch(`${API}${endpoint}`, options);
    } else {
      logout();
    }
  }
  return res;
}

document.getElementById('register-form').onsubmit = async (e) => {
  e.preventDefault();
  const body = {
    nome: document.getElementById('reg-nome').value,
    email: document.getElementById('reg-email').value,
    senha: document.getElementById('reg-senha').value,
    role: document.getElementById('reg-role').value
  };

  const res = await fetch(`${API}/auth/registrar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();

  if (res.ok) {
    authMsg.style.color = '#4ade80';
    authMsg.textContent = 'Conta criada com sucesso! Faça login.';
    document.getElementById('tab-login').click();
  } else {
    authMsg.style.color = '#f87171';
    authMsg.textContent = data.erro || 'Erro ao cadastrar.';
  }
};

document.getElementById('login-form').onsubmit = async (e) => {
  e.preventDefault();
  const body = {
    email: document.getElementById('login-email').value,
    senha: document.getElementById('login-senha').value
  };

  const res = await fetch(`${API}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body)
  });
  const data = await res.json();

  if (res.ok) {
    localStorage.setItem('accessToken', data.accessToken);
    localStorage.setItem('refreshToken', data.refreshToken);
    localStorage.setItem('usuario', JSON.stringify(data.usuario));
    iniciarPainel();
  } else {
    authMsg.style.color = '#f87171';
    authMsg.textContent = data.erro || 'Falha no login.';
  }
};

function logout() {
  localStorage.clear();
  authSection.classList.remove('hidden');
  dashboardSection.classList.add('hidden');
  userInfo.classList.add('hidden');
}

document.getElementById('btn-logout').onclick = logout;

document.getElementById('btn-refresh-manual').onclick = async () => {
  const res = await fetch(`${API}/auth/refresh`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ refreshToken: localStorage.getItem('refreshToken') })
  });
  if (res.ok) {
    const novos = await res.json();
    localStorage.setItem('accessToken', novos.accessToken);
    localStorage.setItem('refreshToken', novos.refreshToken);
    alert('Tokens rotacionados com sucesso! O refresh token anterior foi invalidado.');
  }
};

function iniciarPainel() {
  const usuario = JSON.parse(localStorage.getItem('usuario'));
  if (!usuario) return;

  authSection.classList.add('hidden');
  dashboardSection.classList.remove('hidden');
  userInfo.classList.remove('hidden');
  userBadge.textContent = `${usuario.nome} [${usuario.role}]`;

  if (usuario.role === 'ADMIN') {
    adminPanel.classList.remove('hidden');
    document.getElementById('tasks-title').textContent = 'Todas as Tarefas (Visão ADMIN)';
  } else {
    adminPanel.classList.add('hidden');
    document.getElementById('tasks-title').textContent = 'Minhas Tarefas';
  }

  carregarTarefas();
}

async function carregarTarefas() {
  const res = await authFetch('/tarefas');
  const tarefas = await res.json();
  const list = document.getElementById('task-list');
  document.getElementById('task-count').textContent = tarefas.length;
  list.innerHTML = '';

  tarefas.forEach(t => {
    const li = document.createElement('li');
    const autor = t.user ? ` • Autor: ${t.user.nome}` : '';
    li.innerHTML = `
      <div>
        <strong class="${t.concluida ? 'done' : ''}">${t.titulo}</strong>
        <small style="display:block;color:#94a3b8">${t.descricao || 'Sem descrição'}${autor}</small>
      </div>
      <div class="actions">
        <button class="btn-success" onclick="alternarTarefa('${t.id}', ${!t.concluida})">
          ${t.concluida ? 'Reabrir' : 'Concluir'}
        </button>
        <button class="btn-danger" onclick="excluirTarefa('${t.id}')">Excluir</button>
      </div>
    `;
    list.appendChild(li);
  });
}

document.getElementById('task-form').onsubmit = async (e) => {
  e.preventDefault();
  const titulo = document.getElementById('task-titulo').value;
  const descricao = document.getElementById('task-desc').value;

  await authFetch('/tarefas', {
    method: 'POST',
    body: JSON.stringify({ titulo, descricao })
  });

  document.getElementById('task-titulo').value = '';
  document.getElementById('task-desc').value = '';
  carregarTarefas();
};

window.alternarTarefa = async (id, concluida) => {
  await authFetch(`/tarefas/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ concluida })
  });
  carregarTarefas();
};

window.excluirTarefa = async (id) => {
  await authFetch(`/tarefas/${id}`, { method: 'DELETE' });
  carregarTarefas();
};

document.getElementById('btn-load-users').onclick = async () => {
  const res = await authFetch('/admin/usuarios');
  const users = await res.json();
  const list = document.getElementById('admin-list');
  list.innerHTML = '';
  users.forEach(u => {
    const li = document.createElement('li');
    li.textContent = `${u.nome} (${u.email}) — Perfil: ${u.role}`;
    list.appendChild(li);
  });
};

document.getElementById('btn-load-audit').onclick = async () => {
  const res = await authFetch('/admin/auditoria');
  const logs = await res.json();
  const list = document.getElementById('admin-list');
  list.innerHTML = '';
  logs.forEach(l => {
    const li = document.createElement('li');
    li.textContent = `[${l.acao}] ${l.detalhes || ''}`;
    list.appendChild(li);
  });
};

if (localStorage.getItem('accessToken')) {
  iniciarPainel();
}
