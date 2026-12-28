import Token from "./Token.ts";
import {randomBytes} from "node:crypto";
import type {Request} from "express"

export default class BearerToken extends Token {
  declare private _size: number

  populate(): BearerToken {
    const sizeOpt = process.env['SESSION_TOKEN_BEARER_SIZE']
      ? parseInt(process.env['SESSION_TOKEN_BEARER_SIZE'])
      : 16
    this._str = randomBytes(sizeOpt).toHex()
    this._size = sizeOpt * 2
    return this
  }

  /**
   *
   * @param req
   * @throws ReferenceError the Authorization header is missing
   * @throws Error the token is malformed
   */
  obtain(req: Request): BearerToken {
    const keyHeader = req.get('Authorization')
    if (!keyHeader) {
      throw new ReferenceError('The Authorization header is not set in the Request')
    }
    this._str = keyHeader.substring(keyHeader.lastIndexOf(' ') + 1)
    this._size = (
      process.env['SESSION_TOKEN_BEARER_SIZE']
        ? parseInt(process.env['SESSION_TOKEN_BEARER_SIZE'])
        : 16
    ) * 2
    if (!this.validate()) {
      throw new Error('The Authorization header is formatted improperly')
    }
    return this
  }
  validate(): boolean {
    console.log(this._str, this._str.length, this._size)
    const regexp = new RegExp(`^[0-9a-f]{${this._size}}$`)
    return regexp.test(this._str)
  }

  available(req: Request): boolean {
    return req.get('Authorization') !== undefined
  }
}