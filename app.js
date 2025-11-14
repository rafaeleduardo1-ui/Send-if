const API_URL = 'http://localhost:3000';

let currentUser = JSON.parse(localStorage.getItem('Send-if_currentUser')) || null;
let currentDmUser = null;

function saveCurrentUser() {
    localStorage.setItem('Send-if_currentUser', JSON.stringify(currentUser));
}

function checkLoginAndRedirect(currentPage) {
    if (!currentUser && currentPage !== 'index.html') {
        window.location.href = 'index.html';
        return false;
    }
    if (currentUser && currentPage === 'index.html') {
        window.location.href = 'feed.html'; // Redireciona se já estiver logado
        return false;
    }
    return true;
}

// --- Autenticação (index.html) ---

function toggleAuth() {
    document.getElementById('loginForm').classList.toggle('hidden');
    document.getElementById('registerForm').classList.toggle('hidden');
}

async function register() {
    const username = document.getElementById('regUsername').value.trim();
    const password = document.getElementById('regPassword').value;

    if (!username || !password) {
        showNotification('Preencha todos os campos!');
        return;
    }

    try {
        const response = await fetch(`${API_URL}/register`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        const body = await response.json().catch(() => ({}));

        if (response.status === 201) {
            // Registro bem-sucedido: fazer login automático
            showNotification('Conta criada! Entrando...');
            currentUser = { id: body.id, username };
            saveCurrentUser();
            window.location.href = 'feed.html';
        } else if (response.status === 400) {
            showNotification(body.error || 'Dados inválidos.');
        } else {
            showNotification(body.error || 'Erro ao registrar!');
        }
    } catch (error) {
        console.error('Erro ao registrar:', error);
        showNotification('Não foi possível conectar ao servidor. Verifique se o servidor está rodando.');
    }
}

async function login() {
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value;

    try {
        const response = await fetch(`${API_URL}/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ username, password })
        });

        if (response.ok) {
            const user = await response.json();
            currentUser = user;
            saveCurrentUser();
            window.location.href = 'feed.html';
        } else {
            const error = await response.json();
            showNotification(error.error);
        }
    } catch (error) {
        console.error('Erro ao fazer login:', error);
        showNotification('Erro ao fazer login!');
    }
}

function logout() {
    currentUser = null;
    localStorage.removeItem('Send-if_currentUser');
    window.location.href = 'index.html';
}

// --- Feed (feed.html) ---

async function createPost() {
    const content = document.getElementById('newPost').value.trim();
    if (!content) return;

    try {
        const response = await fetch(`${API_URL}/posts`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser.id, content })
        });

        if (response.ok) {
            document.getElementById('newPost').value = '';
            loadFeed();
            showNotification('Post publicado!');
        } else {
            showNotification('Erro ao publicar o post.');
        }
    } catch (error) {
        console.error('Erro ao criar post:', error);
        showNotification('Erro ao conectar ao servidor.');
    }
}

async function loadFeed() {
    try {
        const response = await fetch(`${API_URL}/posts`);
        if (response.ok) {
            const posts = await response.json();
            const feedDiv = document.getElementById('feedPosts');
            feedDiv.innerHTML = '';

            posts.forEach(post => {
                const { id, username, content, timestamp, hype_count, user_hyped } = post;
                const time = new Date(timestamp).toLocaleString('pt-BR');

                const postDiv = document.createElement('div');
                postDiv.className = 'post';
                postDiv.innerHTML = `
                    <div class="post-header">
                        <span class="post-author">@${username}</span>
                        <span class="post-time">${time}</span>
                    </div>
                    <div class="post-content">${content}</div>
                    <div class="post-actions">
                        <button class="hype-btn ${user_hyped ? 'hyped' : ''}" onclick="toggleHype(${id})">
                            ❤️ ${hype_count}
                        </button>
                    </div>
                `;
                feedDiv.appendChild(postDiv);
            });
        } else {
            showNotification('Erro ao carregar o feed.');
        }
    } catch (error) {
        console.error('Erro ao carregar feed:', error);
        showNotification('Erro ao conectar ao servidor.');
    }
}

async function toggleHype(postId) {
    try {
        const response = await fetch(`${API_URL}/hypes/${postId}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ user_id: currentUser.id })
        });

        if (response.ok) {
            loadFeed();
        } else {
            showNotification('Erro ao dar hype.');
        }
    } catch (error) {
        console.error('Erro ao dar hype:', error);
        showNotification('Erro ao conectar ao servidor.');
    }
}

// --- Utilitários ---

function showNotification(message) {
    const notif = document.createElement('div');
    notif.className = 'notification';
    notif.textContent = message;
    document.body.appendChild(notif);
    setTimeout(() => notif.remove(), 3000);
}