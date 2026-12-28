import {createHmac, randomBytes} from "node:crypto";
import {type Request} from "express"

export default abstract class Token {
  declare protected _str: string
  declare protected _algo: string

  constructor(algo: string) {
    this._algo = algo
  }

  getValue(): string {
    return this._str
  }

  hash(): string {
    const pepper = process.env.pepper ?? ''
    const hmac = createHmac(this._algo, pepper)
    return hmac.update(this._str).digest().toHex()
  }


  abstract populate(): Token

  /**
   *
   * @param req
   * @throws ReferenceError the Authorization header is missing
   * @throws Error the token is malformed
   */
  abstract obtain(req: Request): Token

  abstract validate(): boolean
  abstract available(req: Request): boolean
}