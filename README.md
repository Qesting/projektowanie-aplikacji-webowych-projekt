## Deployment

Copy `.env.example` into `.env` and set variables accordingly

Build and start services

```
docker compose up --build
```

If deploying for the first time, create database

```
docker compose exec be npx sequelize-cli db:create
```

Then run migrations if necessary

```
docker compose exec be npx sequelize-cli db:migrate
```

Default values:

Backend API @ localhost:3000

Frontend @ localhost:8080

## Environment reference
### Database options
- `PSQL_USER`: the user to connect to the PostgreSQL database
- `PSQL_PASSWD`: `PSQL_USER`'s password
- `PSQL_DATABASE`: the database to use
- `PSQL_LOCAL_PORT`: the external `db` port (only inside the compose network)
- `PSQL_DOCKER_PORT`: the internal `db` port, should not be changed
### Backend options
- `NODE_LOCAL_PORT`: the external port to serve the backend
- `NODE_DOCKER_PORT`: the internal `be` port, should not be changed
- `NODE_API_PEPPER`: an additional phrase used during session key hashing
### Frontend options
- `NGINX_LOCAL_PORT`: the external port to serve the frontend
- `NGINX_DOCKER_PORT`: the internal `fe` port, should not be changed