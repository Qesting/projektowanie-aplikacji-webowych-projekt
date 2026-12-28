import type { Request as Req } from "express"
import type SessionInterface from "./SessionInterface.ts";
import type { Express } from "./Express.ts"
import * as core from "express-serve-static-core";

export default interface Request <
  P = core.ParamsDictionary,
  ResBody = any,
  ReqBody = any,
  ReqQuery = core.Query,
  Locals extends Record<string, any> = Record<string, any>,
> extends Req<P, ResBody, ReqBody, ReqQuery, Locals> {
  _session: SessionInterface
  session: () => SessionInterface
  app: Express
}