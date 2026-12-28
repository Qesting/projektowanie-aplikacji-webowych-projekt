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
- `API_PEPPER`: an additional phrase used during session token hashing
- `API_SESSION_LIFETIME`: session lifetime in minutes
- `API_SESSION_TOKEN_TYPE`: currently only `bearer` is supported
- `API_SESSION_TOKEN_HASH_ALGO`: the algorithm to use during the hashing of tokens in the database
- `API_SESSION_TOKEN_BEARER_SIZE`: only matters when `API_SESSION_TOKEN_TYPE` is set to `bearer`; the length of the token in bytes
### Frontend options
- `NGINX_LOCAL_PORT`: the external port to serve the frontend
- `NGINX_DOCKER_PORT`: the internal `fe` port, should not be changed

## Session API
Inspired by the [Laravel session interface](https://api.laravel.com/docs/13.x/Illuminate/Contracts/Session/Session.html).

For now sessions have to be manually opened using the `SessionInterface.open()` method.

The API requires the `SessionInterface.middleware()` middleware to be added to the stack.

The methods marked `(A)` are asynchronous. The methods marked `(S)` open a Promise to save the session data into the database, but are themselves synchronous.

### Registering

#### `middleware`
*static*
Create and register the session middleware.
##### returns
`(Request, Response, Function) => void`

### Retrieving data

#### `get`
Retrieves a single value with built–in null coalescing.
##### arguments
- `key: string`: the session data key to retrieve
- `defaultValue: any`: the fallback value
##### returns
`any`: the value of the `key` key in session data or `defaultValue` in case of `null` or `undefined`

#### `all`
Retrieves all session data.
##### returns
`{[key: string]: any}`: all session data

#### `only`
Retrieves the values of only specified keys.
##### arguments
- `keys: string[]`: an array of session data keys to retrieve
##### returns
`{[key: string]: any}`: the values of all specified keys

#### `except`
Retrieves the values of all keys except the ones specified.
##### arguments
- `keys: string[]`: an array of session data keys **NOT** to retrieve
##### returns
`{key: string]: any}`: all values in the session data except these of the specified keys

#### `pull`
*(S)*
Retrieves a value and deletes it from the session data.
##### arguments
- `key: string`: the key to retrieve
- `defaultValue: any`: a fallback value
##### returns
The value of `key` or `defaultValue` if it is `undefined`

### Testing existence

#### `has`
Tests whether the key is not `undefined`.
##### arguments
- `key: string`: the key to test against
##### returns
`boolean`

#### `exists`
Tests whether the key **IS NOT** `undefined` or `null`.
##### arguments
- `key: string`: the key to test against
##### returns
`boolean`

#### `missing`
Tests whether the key **IS** `undefined` or `null`.
##### arguments
- `key: string`: the key to test against
##### returns
`boolean`: whether the key does **NOT** exist in the session data or is `null`

### Saving data

#### `put`
*(S)*
Adds a key to the session data.
##### arguments
- `key: string`: the key to save the value at
- `value: any`: the value to be saved
##### returns
`SessionInterface`

#### `push`
*(S)*
Pushes a value into an array saved in the session data.
##### arguments
- `key: string`: the key of the array
- `value: any`: the value to add to the array
##### returns
`SessionInterface`
##### throws
`TypeError` if the element at `key` is not an array

#### `increment`
*(S)*
Increments the value of a key.
##### arguments
- `key: string`: the key to increment
- `incrementBy: number`: the amount to increment; defaults to 1
##### returns
`SessionInterface`

#### `decrement`
*(S)*
Decrements the value of a key.
##### arguments
- `key: string`: the key to decrement
- `decrementBy: number`: the amount to decrement; defaults to 1
##### returns
`SessionInterface`

### Flashing data

#### `flash`
*(S)*
Saves data for the next request only.
##### arguments
- `key: string`: the key to save the value at
- `value: any`: the value to save
##### returns
`SessionInterface`

#### `reflash`
*(S)*
Marks all flash data as fresh.
##### returns
`SessionInterface`

#### `keep`
*(S)*
Marks the given keys in flash data as fresh.
##### arguments
- `keys: string[]`: an array of keys
##### returns
`SessionInterface`

#### `now`
*(S)*
Saves data for the current request only.
##### arguments
- `key: string`: the key to save the value at
- `value: any`: the value to save
##### returns
`SessionInterface`

### Deleting data

#### `forget`
*(S)*
Deletes specified keys from session data.
##### arguments
- `key: string|string[]` the key or array of keys to delete
##### returns
`SessionInterface`

#### `flush`
*(S)*
Deletes all session data.
##### returns
`SessionInterface`

### Token and status manipulation

#### `open`
*(A)*
Creates a new session. If this method is called while there is already a session opened, that session will be `destroy`ed first.
##### arguments
- `req: Request`
##### returns
`string`

#### `regenerate`
*(A)*
Generates a new token for the session.
##### returns
`string`

#### `invalidate`
*(A)*
Deletes all session data and generates a new token.
##### returns
`string`

#### `destroy`
*(A)*
Deletes all session data, disassociates the session from the user (if exists) and generates a new token.
##### returns
`string`