## Table of Contents

- [Deployment](#deployment)
- [Environment Reference](#environment-reference)
    - [Database Options](#database-options)
    - [Backend Options](#backend-options)
    - [Frontend Options](#frontend-options)
- [API Routes](#api-routes)
    - [User Routes](#user-routes)
        - [[POST] /register](#post-register)
        - [[POST] /login](#post-login)
        - [[GET] /logout](#get-logout)
        - [[GET] /users/{id}](#get-usersid)
    - [Post Routes](#post-routes)
        - [[GET] /posts](#get-posts)
        - [[GET] /posts/{id}](#get-postsid)
        - [[POST] /posts](#post-posts)
        - [[PATCH] /posts/{id}](#patch-postsid)
        - [[DELETE] /posts/{id}](#delete-postsid)
    - [Comment Routes](#comment-routes)
        - [[POST] /posts/{id}/comments](#post-postsidcomments)
        - [[PATCH] /posts/{pid}/comments/{cid}](#patch-postspidcommentscid)
        - [[DELETE] /posts/{pid}/comments/{cid}](#delete-postspidcommentscid)
    - [Moderation Routes](#moderation-routes)
        - [[POST] /report](#post-report)
        - [[GET] /users/{id}/reports](#get-usersidreports)
        - [[GET] /users/{id}/rulings](#get-usersidrulings)
        - [[POST] /users/{id}/rulings](#post-usersidrulings)
- [Middleware](#middleware)
    - [rejectIfAuthenticated](#rejectifauthenticated)
    - [rejectIfNotAuthenticated](#rejectifnotauthenticated)
    - [requirePasswordAuthentication](#requirepasswordauthentication)
- [Session API](#session-api)
    - [Registering](#registering)
        - [middleware](#middleware-1)
    - [Retrieving Data](#retrieving-data)
        - [get](#get)
        - [all](#all)
        - [only](#only)
        - [except](#except)
        - [pull](#pull)
    - [Testing Existence](#testing-existence)
        - [has](#has)
        - [exists](#exists)
        - [missing](#missing)
    - [Saving Data](#saving-data)
        - [put](#put)
        - [push](#push)
        - [increment](#increment)
        - [decrement](#decrement)
    - [Flashing Data](#flashing-data)
        - [flash](#flash)
        - [reflash](#reflash)
        - [keep](#keep)
        - [now](#now)
    - [Deleting Data](#deleting-data)
        - [forget](#forget)
        - [flush](#flush)
    - [Token and Status Manipulation](#token-and-status-manipulation)
        - [open](#open)
        - [regenerate](#regenerate)
        - [invalidate](#invalidate)
        - [destroy](#destroy)
- [Validation API](#validation-api)
    - [Password Validation](#password-validation)
## Deployment

Copy `.env.example` into `.env` and set variables accordingly.

Build and start services:

```
docker compose up --build
```

If deploying for the first time, create database:

```
docker compose exec be npx sequelize-cli db:create
```

Then run migrations if necessary:

```
docker compose exec be npx sequelize-cli db:migrate
```

Default values:

Backend API @ localhost:3000

Frontend @ localhost:8080

## Environment Reference
### Database Options
- `PSQL_USER`: the user to connect to the PostgreSQL database
- `PSQL_PASSWD`: `PSQL_USER`'s password
- `PSQL_DATABASE`: the database to use
- `PSQL_LOCAL_PORT`: the external `db` port (only inside the compose network)
- `PSQL_DOCKER_PORT`: the internal `db` port, should not be changed
### Backend Options
- `NODE_LOCAL_PORT`: the external port to serve the backend
- `NODE_DOCKER_PORT`: the internal `be` port, should not be changed
- `API_PEPPER`: an additional phrase used during session token hashing
- `API_SESSION_LIFETIME`: session lifetime in minutes
- `API_SESSION_TOKEN_TYPE`: currently only `bearer` is supported
- `API_SESSION_TOKEN_HASH_ALGO`: the algorithm to use during the hashing of tokens in the database
- `API_SESSION_TOKEN_BEARER_SIZE`: only matters when `API_SESSION_TOKEN_TYPE` is set to `bearer`; the length of the token in bytes
### Frontend Options
- `NGINX_LOCAL_PORT`: the external port to serve the frontend
- `NGINX_DOCKER_PORT`: the internal `fe` port, should not be changed

## API Routes

All successful responses (detailed in the *Response* section of each entry) have an additional `status: 200` field.

Requests rejected due to validation errors yield responses of following shape:
```
{
    status: 400,
    errors: Record<string, ValidationRuleKey[]>
}
```
where `ValidationRuleKey` is the string signature of a validation rule (see [Validation API](#validation-api)).

Requests with `ulid` route parameters require that parameter to identify a row in the database.
Passing a non–ULID value will result in a `{ status: 400 }` response. 
Passing an ULID matching no row will result in a ` {status: 404 }` response.

### User Routes

#### [POST] /register
Create a new user and open a session.
##### → Middleware
`rejectIfAuthenticated`, `express.json`
##### → Request
```
{
    username: string,
    password: string,
    passwordConfirm: string
}
```
##### → Validation
- `username: required; range:4,255; unique:users,username`
- `password: required; range:8,255; password.mixedCase; password.number; confirm`
##### → Response
```
{
    user: User,
    token: string
}
```

#### [POST] /login
Check credentials and open a session. *NOTE: an incorrect password results in a `username: exists` error as well.*
##### → Middleware
`rejectIfAuthenticated`, `express.json`
##### → Request
```
{
    username: string,
    password: string
}
```
##### → Validation
- `username: required; exists:user,username`
- `password: required`
##### → Response
```
{
    user: User,
    token: string
}
```

#### [GET] logout
Destroy an open session. Not that all session data is lost, as the session is deleted from database.
##### → Middleware
`rejectIfNotAuthenticated`

### Post Routes

#### [GET] /users/{id}
Create a new user and open a session.
##### → Parameters
- `id: ulid`: the ID of the user to retrieve
##### → Query
- `page?: number = 1, > 0`
- `pageSize?: number = 12, > 0`

Query parameter validation errors result in a `{ status: 400 }` response.
##### → Response
```
{
    user: User,
    posts: Post[],
    pages: number
}
```

If the currently authenticated user is the same as the requested one or is a moderator (`isMod = true`) an additional field is added:

```
rulings: Ruling[]
```

This field contains active moderator rulings applied to the user.

#### [DELETE] /users/{id}
Delete a user and all associated models.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`, `requirePasswordAuthentication`
##### → Parameters
- `id: ulid`: the id of user to delete.

If the authenticated user is not a moderator or the user to delete the request will be rejected with a `{ status: 403 }` response.

#### [GET] /posts
Retrieve a list of posts
##### → Query
- `page?: number = 1, > 0`
- `pageSize?: number = 12, > 0`

Query parameter validation errors result in a `{ status: 400 }` response.
##### → Response
```
{
    posts: Posts[] with comments with user,
    pages: number
}
```

#### [GET] /posts/{id}
Retrieve a specified post along with comments.
##### → Parameters
- `id: ulid`: the ID of the post to retrieve
##### → Query
- `page?: number = 1, > 0`
- `pageSize?: number = 12, > 0`
##### → Response
```
{
    post: Post with user, comments,
    pages: number
}
```

#### [POST] /posts
Create a new post.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Request
```
{
    title: string,
    content: string
}
```
##### → Validation
- `title: required; range:4,255`
- `content: required; max:65536`
##### → Response
```
{
    post: Post
}
```

#### [PATCH] /posts/{id}
Update a post.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Parameters
- `id: ulid`: the ID of the post to retrieve
##### → Request
```
{
    title: string,
    content: string
}
```
##### → Validation
- `title: required; range:4,255`
- `content: required; max:65536`
##### → Response
```
{
    post: Post with comments
}
```
If the authenticated user does not match the `userId` column of the post, a `{ status: 403 }` response will be sent instead.

#### [DELETE] /posts/{id}
Delete a post.
##### → Middleware
`rejectIfNotAuthenticated`
##### → Parameters
- `id: ulid`: the ID of the post to retrieve
  If the authenticated user is not a moderator and does not match the `userId` column of the post, a `{ status: 403 }` response will be sent instead.

### Comment Routes

#### [POST] /posts/{id}/comments
Create a comment for a post.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Parameters
- `id: ulid`: the ID of the post to retrieve
##### → Request
```
{
    content: string,
    parentId?: null
}
```
##### → Validation
- `content: required; max:4096`
- `parentId: bail; if_present:exists:comments,id`
##### → Response
```
{
    comment: Comment
}
```

#### [PATCH] /posts/{pid}/comments/{cid}
Update a comment.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Parameters
- `pid: ulid`: the ID of the post the comment belongs to.
- `cid: ulid`: the ID of the comment.
##### → Request
```
{
    content: string
}
```
##### → Validation
- `content: required; max:4096`
##### → Response
```
{
    comment: Comment
}
```

#### [DELETE] /posts/{pid}/comments/{cid}
Delete a comment.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Parameters
- `pid: ulid`: the ID of the post the comment belongs to.
- `cid: ulid`: the ID of the comment.

### Moderation Routes

#### [POST] /report
Report a post or comment.
##### → Middleware
`rejectIfNotAuthenticated`, `express.json`
##### → Request
```
{
    reportableId: ulid,
    reportableType: 'Post'|'Comment',
    reason: string
}
```
##### → Validation
- `reason: required; range:10,255`
- `reportableType: required; in:Post,Comment`
- `reportableId: bail; required; ulid`
  - `reportableType == Post => exists:posts,id`
  - `reportableType == Comment => exists:comments,id`

#### [GET] /users/{id}/reports
See active reports on the user.
##### → Middleware
`rejectIfNotAuthenticated`, `rejectIfNotMod`
##### → Parameters
- `id: ulid`: the ID of the user. 
If it is equal to the ID of the authenticated user, the request will be rejected with a `{ status: 403 }` response.
##### → Response
```
{
    user: User,
    reports: Report[] with user, reportable: Comment|Post
}
```

#### [GET] /users/{id}/rulings
See moderator rulings on the user.
##### → Middleware
`rejectIfNotAuthenticated`, `rejectIfNotMod`
##### → Parameters
- `id: ulid`: the ID of the user.
  If it is equal to the ID of the authenticated user, the request will be rejected with a `{ status: 403 }` response.
##### → Response
```
{
    user: User,
    rulings: Ruling[] with reviewer: User
}
```

#### [POST] /users/{id}/rulings
Create a new ruling. Sets all active reports for the user to inactive and their reviewer to the authenticated user.
##### → Middleware
`rejectIfNotAuthenticated`, `rejectIfNotMod`, `express.json`
##### → Parameters
- `id: ulid`: the ID of the user.
  If it is equal to the ID of the authenticated user, the request will be rejected with a `{ status: 403 }` response.
##### → Request
```
{
    reason: string,
    type: 'NONE'|'WARN'|'SUSP'|'BAN',
    until: date
}
```
##### → Validation
- `reason: required; range:10,255`
- `type: required; in:NONE,WARN,SUSP,BAN`
- `until: required; date; future`
##### → Response
```
{
    ruling: Ruling
}
```

## Middleware

### rejectIfAuthenticated
If the request contains an open session whose `userId` is not null the request is terminated and a `{ status: 403 }` response is sent.
Must be used after `SessionInterface.middleware`.

### rejectIfNotAuthenticated
If the request has no open session or its `userId` is null the request is terminated and a `{ status: 401 }` response is sent.
Sends a 'WWW-Authenticate: Bearer' header.
Must be used after `SessionInterface.middleware`.

### requirePasswordAuthentication
The request body must contain a `password` field whose value corresponds to the password of the authenticated user.
If the password is missing or invalid a `{ status: 401 }` response is sent. 
Does not set a `WWW-Authenticate` header.
The same response is set if there is no authenticated user but with a `WWW-Authenticate: Bearer` header.

Functionally incorporates similar checks to [rejectIfNotAuthenticated](#rejectifnotauthenticated) but must be used after `SessionInterface.middleware` and `express.json`.
Therefore, **rejectIfNotAuthenticated** may still be used in the stack to terminate misformed requests before `express.json` is called.
In case of a correct request the performance overhead will be minimal as **rejectIfNotAuthenticated** does not load the user from the database and depends on a single check.

### rejectIfNotMod
The authenticated user must be a moderator, that is have their `isMod` field set to `true`. 
Unless that is the case, the request will be rejected with a `{ status: 403 }` response.

## Session API
Inspired by the [Laravel session interface](https://api.laravel.com/docs/13.x/Illuminate/Contracts/Session/Session.html).

For now sessions have to be manually opened using the `SessionInterface.open()` method.

The API requires the `SessionInterface.middleware()` middleware to be added to the stack.

The methods marked `(A)` are asynchronous. The methods marked `(S)` open a Promise to save the session data into the database, but are themselves synchronous.

### Registering

#### middleware
*static*
Create and register the session middleware.
##### → returns
`(Request, Response, Function) => void`

### Retrieving Data

#### get
Retrieves a single value with built–in null coalescing.
##### → arguments
- `key: string`: the session data key to retrieve
- `defaultValue: any`: the fallback value
##### → returns
`any`: the value of the `key` key in session data or `defaultValue` in case of `null` or `undefined`

#### all
Retrieves all session data.
##### → returns
`{[key: string]: any}`: all session data

#### only
Retrieves the values of only specified keys.
##### → arguments
- `keys: string[]`: an array of session data keys to retrieve
##### → returns
`{[key: string]: any}`: the values of all specified keys

#### except
Retrieves the values of all keys except the ones specified.
##### → arguments
- `keys: string[]`: an array of session data keys **NOT** to retrieve
##### → returns
`{key: string]: any}`: all values in the session data except these of the specified keys

#### pull
*(S)*
Retrieves a value and deletes it from the session data.
##### → arguments
- `key: string`: the key to retrieve
- `defaultValue: any`: a fallback value
##### → returns
The value of `key` or `defaultValue` if it is `undefined`

### Testing Existence

#### has
Tests whether the key is not `undefined`.
##### → arguments
- `key: string`: the key to test against
##### → returns
`boolean`

#### exists
Tests whether the key **IS NOT** `undefined` or `null`.
##### → arguments
- `key: string`: the key to test against
##### → returns
`boolean`

#### missing
Tests whether the key **IS** `undefined` or `null`.
##### → arguments
- `key: string`: the key to test against
##### → returns
`boolean`: whether the key does **NOT** exist in the session data or is `null`

### Saving Data

#### put
*(S)*
Adds a key to the session data.
##### → arguments
- `key: string`: the key to save the value at
- `value: any`: the value to be saved
##### → returns
`SessionInterface`

#### push
*(S)*
Pushes a value into an array saved in the session data.
##### → arguments
- `key: string`: the key of the array
- `value: any`: the value to add to the array
##### → returns
`SessionInterface`
##### → throws
`TypeError` if the element at `key` is not an array

#### increment
*(S)*
Increments the value of a key.
##### → arguments
- `key: string`: the key to increment
- `incrementBy: number`: the amount to increment; defaults to 1
##### → returns
`SessionInterface`

#### decrement
*(S)*
Decrements the value of a key.
##### → arguments
- `key: string`: the key to decrement
- `decrementBy: number`: the amount to decrement; defaults to 1
##### → returns
`SessionInterface`

### Flashing Data

#### flash
*(S)*
Saves data for the next request only.
##### → arguments
- `key: string`: the key to save the value at
- `value: any`: the value to save
##### → returns
`SessionInterface`

#### reflash
*(S)*
Marks all flash data as fresh.
##### → returns
`SessionInterface`

#### keep
*(S)*
Marks the given keys in flash data as fresh.
##### → arguments
- `keys: string[]`: an array of keys
##### → returns
`SessionInterface`

#### now
*(S)*
Saves data for the current request only.
##### → arguments
- `key: string`: the key to save the value at
- `value: any`: the value to save
##### → returns
`SessionInterface`

### Deleting Data

#### forget
*(S)*
Deletes specified keys from session data.
##### → arguments
- `key: string|string[]` the key or array of keys to delete
##### → returns
`SessionInterface`

#### flush
*(S)*
Deletes all session data.
##### → returns
`SessionInterface`

### Token and Status Manipulation

#### open
*(A)*
Creates a new session. If this method is called while there is already a session opened, that session will be `destroy`ed first.
##### → arguments
- `req: Request`
##### → returns
`string`

#### regenerate
*(A)*
Generates a new token for the session.
##### → returns
`string`

#### invalidate
*(A)*
Deletes all session data and generates a new token.
##### → returns
`string`

#### destroy
*(A)*
Deletes all session data, disassociates the session from the user (if exists) and generates a new token.
##### → return
`string`

## Validation API

Not implemented as yet, but the internal error codes are the same or similar to what the validation rule format is planned to be.
Hence, these rules/codes are documented here.
String validation powered by `validator`.

- `required`: the field must be present and non–empty
- `range:{min},{max}`: the field must be between `min` and `max` characters. Expansion to other data types (numbers, arrays) is expected.
- `unique`: eventually will be expanded to `unique:{table},{column=id}`. There must be no matches in the table for the given column and value.
- `exists`: eventually `exists:{table},{column=id}`. There must already be an entry within the specified table that matches the column and value.
- `confirm`: there must be a `{field}Confirm` field in the request body whose value equals that of the given field.
- `max:{length}`: the field must be no longer than `length` characters. Expansion planned as with `range`.
- `if_present:{rule}`: resolve the given `rule` only if the field is present in the request.
- `bail`: does not validate by itself and as such is not returned as an error code. The validation of the field will end on the first error instead of resolving all rules.
- `ulid`: the value must be a valid ULID.
- `date`: the value must be an [RFC 9557](https://datatracker.ietf.org/doc/rfc9557/) date string.
### Password Validation

- `password.mixedCase`: the value of the field must contain at least one uppercase and one lowercase letter. Uses Unicode–aware RegExp to match non–ASCII letters.
- `password.number`: the value of the field must contain at least one digit.