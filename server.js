const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const bodyParser = require('body-parser');
const cors = require('cors');

const app = express();
const db = new sqlite3.Database('./send-if.db');

app.use(cors());
app.use(bodyParser.json());

// Inicializa o banco de dados
db.serialize(() => {
    db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", (err, row) => {
        if (err) {
            console.error('Erro ao verificar tabelas no banco de dados:', err);
            return;
        }

        if (!row) {
            console.log('Banco de dados vazio. Criando tabelas...');
            db.run(`
                CREATE TABLE IF NOT EXISTS users (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    username TEXT UNIQUE,
                    password TEXT
                );
            `);
            db.run(`
                CREATE TABLE IF NOT EXISTS posts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    content TEXT,
                    timestamp INTEGER,
                    FOREIGN KEY (user_id) REFERENCES users(id)
                );
            `);
            db.run(`
                CREATE TABLE IF NOT EXISTS hypes (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    user_id INTEGER,
                    post_id INTEGER,
                    FOREIGN KEY (user_id) REFERENCES users(id),
                    FOREIGN KEY (post_id) REFERENCES posts(id),
                    UNIQUE(user_id, post_id)
                );
            `);
            db.run(`
                CREATE TABLE IF NOT EXISTS messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    from_user INTEGER,
                    to_user INTEGER,
                    content TEXT,
                    timestamp INTEGER,
                    read INTEGER DEFAULT 0,
                    FOREIGN KEY (from_user) REFERENCES users(id),
                    FOREIGN KEY (to_user) REFERENCES users(id)
                );
            `);
            console.log('Tabelas criadas com sucesso.');
        } else {
            console.log('Banco de dados já inicializado.');
        }
    });
});

// Rota para registrar um usuário
app.post('/register', (req, res) => {
    const { username, password } = req.body || {};
    if (!username || !password) {
        return res.status(400).json({ error: 'Preencha username e password.' });
    }

    // Verifica se já existe
    db.get('SELECT id FROM users WHERE username = ?', [username], (err, row) => {
        if (err) {
            console.error('DB error (select):', err);
            return res.status(500).json({ error: 'Erro interno no servidor.' });
        }
        if (row) {
            return res.status(400).json({ error: 'Usuário já existe!' });
        }

        db.run('INSERT INTO users (username, password) VALUES (?, ?)', [username, password], function (err) {
            if (err) {
                console.error('DB error (insert):', err);
                return res.status(500).json({ error: 'Erro ao criar usuário.' });
            }
            // Retorna o usuário criado
            return res.status(201).json({ id: this.lastID, username });
        });
    });
});

// Rota de healthcheck simples
app.get('/health', (req, res) => {
    res.json({ ok: true });
});

// Rota para autenticar um usuário
app.post('/login', (req, res) => {
    const { username, password } = req.body;
    db.get('SELECT id, username FROM users WHERE username = ? AND password = ?', [username, password], (err, row) => {
        if (row) {
            res.json(row);
        } else {
            res.status(401).json({ error: 'Usuário ou senha incorretos!' });
        }
    });
});

// Inicia o servidor
const PORT = 3000;
app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
