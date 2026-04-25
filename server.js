process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
import 'dotenv/config';
import express from 'express';
import cors from 'cors';

const app = express();

const CORS_ORIGIN = process.env.CORS_ORIGIN || 'https://dev.dashboard-app.net';

app.use(
    cors({
        origin: CORS_ORIGIN,
        methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Authorization', 'Content-Type'],
    }),
);

const {
    KEYCLOAK_BASE_URL,
    KEYCLOAK_REALM,
    KEYCLOAK_ADMIN_USER,
    KEYCLOAK_ADMIN_PASSWORD,
} = process.env;

console.log('ENV CHECK:', {
    KEYCLOAK_BASE_URL,
    KEYCLOAK_REALM,
    KEYCLOAK_ADMIN_USER,
    HAS_PASSWORD: !!KEYCLOAK_ADMIN_PASSWORD,
    CORS_ORIGIN,
});

async function getAdminToken() {
    const res = await fetch(
        `${KEYCLOAK_BASE_URL}/realms/${KEYCLOAK_REALM}/protocol/openid-connect/token`,
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: new URLSearchParams({
                grant_type: 'password',
                client_id: 'admin-cli',
                username: KEYCLOAK_ADMIN_USER,
                password: KEYCLOAK_ADMIN_PASSWORD,
            }),
        },
    );

    const text = await res.text();
    console.log('TOKEN STATUS:', res.status);
    console.log('TOKEN BODY:', text);

    if (!res.ok) {
        throw new Error('admin token failed');
    }

    return JSON.parse(text).access_token;
}

app.get('/api/users', async (_req, res) => {
    console.log('USERS ENDPOINT HIT');

    try {
        const token = await getAdminToken();
        const { first, max, search, username } = _req.query;

        const query = [
            typeof first === 'string' && first && `first=${first}`,
            typeof max === 'string' && max && `max=${max}`,
            typeof search === 'string' && search && `search=${search}`,
            typeof username === 'string' && username && `username=${encodeURIComponent(username)}`,
        ]
            .filter(Boolean)
            .join('&');

        const url = `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}/users${
            query ? `?${query}` : ''
        }`;

        const kcRes = await fetch(url, {
            headers: {
                Authorization: `Bearer ${token}`,
            },
        });

        const text = await kcRes.text();
        console.log('KC STATUS:', kcRes.status);
        console.log('KC BODY:', text);
        res.status(kcRes.status).type('application/json').send(text);
    } catch (err) {
        console.error('ERROR FROM /api/users:', err);
        res.status(500).json({ error: 'internal_server_error' });
    }
});

app.get('/api/users/:id', async (req, res) => {
    try {
        const token = await getAdminToken();
        const { id } = req.params;

        const kcRes = await fetch(
            `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}/users/${id}`,
            {
                headers: {
                    Authorization: `Bearer ${token}`,
                },
            },
        );

        const text = await kcRes.text();
        res.status(kcRes.status).type('application/json').send(text);
    } catch (err) {
        res.status(500).json({ error: 'failed_to_fetch_user' });
    }
});

app.use(express.json());

app.post('/api/users', async (req, res) => {
    try {
        const token = await getAdminToken();

        const kcRes = await fetch(
            `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}/users`,
            {
                method: 'POST',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(req.body),
            },
        );

        if (kcRes.status === 201) {
            return res.status(201).end();
        }

        const text = await kcRes.text();
        return res.status(kcRes.status).type('application/json').send(text);
    } catch (err) {
        console.error('ERROR FROM POST /api/users:', err);
        return res.status(500).json({ error: 'failed_to_create_user' });
    }
});

app.put('/api/users/:id/reset-password', async (req, res) => {
    try {
        const token = await getAdminToken();
        const { id } = req.params;

        const kcRes = await fetch(
            `${KEYCLOAK_BASE_URL}/admin/realms/${KEYCLOAK_REALM}/users/${id}/reset-password`,
            {
                method: 'PUT',
                headers: {
                    Authorization: `Bearer ${token}`,
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(req.body),
            },
        );

        if (kcRes.status === 204) {
            return res.status(204).end();
        }

        const text = await kcRes.text();
        return res.status(kcRes.status).type('application/json').send(text);
    } catch (err) {
        console.error('ERROR FROM PUT /api/users/:id/reset-password:', err);
        return res.status(500).json({ error: 'failed_to_reset_password' });
    }
});

app.listen(3000, () => {
    console.log('Keycloak BFF running on :3000');
});