import type {Session} from "../models/session.ts";
import type {Response} from "express"
import type Token from "./Token.ts";
import BearerToken from "./BearerToken.ts";
import type Request from "./Request.ts"
import type {User} from "../models/user.ts";
import {BaseError} from "sequelize";

const tokenTypes = { bearer: BearerToken }

export default class SessionInterface {
  declare private _session: Session | null
  declare private _data: { [key: string]: any }
  declare private _flash: { key: string, aged: boolean }[]
  declare private _token: Token
  declare private _lifetime: number

  constructor() {
    this._data = {}
    this._flash = []
  }

  getToken(): Token {
    return this._token
  }

  private async save() {
    if (!this._session) throw new Error('There is no open session')
    this._session.payload = JSON.stringify({data: this._data, flash: this._flash})
    await this._session.save()
  }
  private age(): SessionInterface {
    for (let index = 0; index < this._flash.length;) {
      if (this._flash[index].aged) {
        // element is malformed or scheduled for deletion
        this.forget(this._flash[index].key)
        this._flash.splice(index, 1) // do not advance index, element is deleted in place
      } else {
        this._flash[index++].aged = true
      }
    }
    return this
  }
  private async populate(req: Request): Promise<SessionInterface> {
    const app = req.app
    let session: Session | null = null
    if (this._token.available(req)) {
      session = await app.dbi.models.Session.match(req, this._token)
      if (session) {
        // DONE: session expire time env variable
        if (session.lastActivity + this._lifetime < Date.now()) {
          await session.destroy()
          session = null
        } else {
          session.lastActivity = Date.now()
          session.save().then() // no await is intended behaviour
        }
      }
    }
    this._session = session
    const payload = this._session?.payload ? JSON.parse(this._session.payload) : {data: {}, flash: []}
    this._data = payload.data
    this._flash = payload.flash

    return this
  }
  static middleware() {
    return async (req: Request, res: Response, next: Function ) => {
      req._session = new SessionInterface()

      req._session._lifetime = (
        process.env['SESSION_LIFETIME']
          ? parseInt(process.env['SESSION_LIFETIME'])
          : 120
      ) * 60 * 1000

      const tokenHashAlgo = process.env['SESSION_TOKEN_HASH_ALGO'] ?? 'sha-256'
      const tokenType = process.env['SESSION_TOKEN_TYPE'] as keyof typeof tokenTypes
      req._session._token = new (tokenTypes[tokenType])(tokenHashAlgo)

      try {
        await req._session.populate(req)
      } catch (e) {
        if (!(e instanceof BaseError)) {
          res.sendStatus(400).json({
            status: 400
          })
          return
        }
      }
      req._session.age()
      next()
    }
  }

  get(key: string, defaultValue: any = null): any {
    return this._data[key] ?? defaultValue
  }
  all(): typeof this._data {
    return this._data
  }
  only(keys: string[]): {[key: string]: any} {
    const result: {[key: string]: any} = {}
    for (let index = 0; index < keys.length; ++index) {
      result[keys[index]] = this._data[keys[index]]
    }
    return result
  }
  except(keys: string[]) : {[key: string]: any} {
    const result: {[key: string]: any} = {}
    const payloadKeys = Object.keys(this._data)
    for (let index = 0; index < keys.length; ++index) {
      if (keys.includes(payloadKeys[index])) continue
      result[payloadKeys[index]] = this._data[payloadKeys[index]]
    }
    return result
  }
  has(key: string): boolean {
    return this._data[key] !== null && this._data[key] !== undefined
  }
  exists(key: string): boolean {
    return this._data[key] !== undefined
  }
  missing(key: string): boolean {
    return !this.exists(key)
  }

  put(key: string, value: any): SessionInterface {
    this._data[key] = value
    this.save().then()
    return this
  }
  push(key: string, value: any): SessionInterface {
    if (!Array.isArray(this._data[key])) throw new TypeError(`'${key}' is not an array`)
    this._data[key].push(value)
    this.save().then()
    return this
  }
  pull(key: string, defaultValue: any = null): any {
    const val = this._data[key] ?? defaultValue
    delete this._data[key]
    this.save().then()
    return val
  }
  increment(key: string, incrementBy: number = 1): SessionInterface {
    this._data[key] += incrementBy
    this.save().then()
    return this
  }
  decrement(key: string, decrementBy: number = 1): SessionInterface {
    this._data[key] -= decrementBy
    this.save().then()
    return this
  }

  flash(key: string, value: any): SessionInterface {
    this.put(key, value)
    this._flash.push({ key: key, aged: false })
    this.save().then()
    return this
  }
  reflash(): SessionInterface {
    for (let index = 0; index < this._flash.length; ++index) {
      if (this._flash[index].aged) this._flash[index].aged = false
    }
    this.save().then()
    return this
  }
  keep(keys: string[]): SessionInterface {
    for (let index = 0; index < keys.length; ++index) {
      const flash = this._flash.find(e => e.key === keys[index] && e.aged)
      if (flash) flash.aged = false
    }
    this.save().then()
    return this
  }
  now(key: string, value: any): SessionInterface {
    this.put(key, value)
    this._flash.push({ key: key, aged: true })
    this.save().then()
    return this
  }

  forget(key: string|string[]): SessionInterface {
    if (typeof key === 'string') {
      delete this._data[key]
    } else {
      for (let index = 0; index < key.length; ++index) {
        delete this._data[key[index]]
      }
    }
    this.save().then()
    return this
  }
  flush(): SessionInterface {
    this._data = {}
    this._flash = []
    this.save().then()
    return this
  }

  async regenerate(): Promise<string> {
    const token = this._token.populate()
    const hash = token.hash()
    if (!this._session) throw new Error('There is no open session')
    this._session.token = hash
    await this._session.save() // in this case it is good to wait
    return token.getValue()
  }
  async invalidate(): Promise<string> {
    // no call to SessionInterface.flush to save only once
    this._data = {}
    this._flash = []
    return await this.regenerate()
  }

  async destroy() {
    if (!this._session) throw new Error('There is no open session')
    this._data = {}
    this._flash = []
    await this._session.destroy()
  }
  async open(req: Request, user: User|null): Promise<string> {
    if (this._session) await this.destroy()
    const session = req.app.dbi.models.Session.make(req, user)
    this._session = session.session
    await session.session.save()
    return session.token
  }

  id(): string|null {
    return this?._session?.userId ?? null
  }

  async user(): Promise<User|null> {
    if (!this._session) return null
    return this._session.userId
      ? await this._session.getUser()
      : null
  }
}