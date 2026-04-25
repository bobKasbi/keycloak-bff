# Keycloak BFF

Small Node.js / Express backend-for-frontend service for user management through the Keycloak Admin API.

## Tech Stack

- Node.js
- Express
- Keycloak Admin API
- Docker
- Kubernetes / Helm
- GitLab CI/CD

## Features

- Keycloak admin token handling
- User listing
- User creation
- User update
- Password reset endpoint
- CORS configuration for frontend integration
- Helm-based deployment setup

## Configuration

Runtime configuration is provided through environment variables:

```env
KEYCLOAK_BASE_URL=
KEYCLOAK_REALM=
KEYCLOAK_ADMIN_USER=
KEYCLOAK_ADMIN_PASSWORD=
CORS_ORIGIN=
```

No real credentials are stored in this public repository.

## Local Development

```bash
npm install
node server.js
```

## Related Project

Frontend dashboard:
https://github.com/bobKasbi/dashboard-dev
