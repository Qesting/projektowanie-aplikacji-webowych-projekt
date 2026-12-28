import {default as createExpressApp, type Express as Exp} from "express";
import type {DatabaseInterface} from "../models/types/DatabaseInterface.ts";
import type SessionInterface from "./SessionInterface.ts";

export interface Express extends Exp {
  dbi: DatabaseInterface
}

export default function express(dbi: DatabaseInterface) {
  const app = createExpressApp() as Express
  app.dbi = dbi
  return app
}