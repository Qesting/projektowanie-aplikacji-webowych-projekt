import type Request from "../session/Request.ts"
import { type Response } from "express"

export default function requirePasswordAuthentication() {
  return async (req: Request, res: Response, next: Function) => {
    const password = req.body?.password
    if (!password) {
      res.json({
        status: 401
      }).status(401)
      return
    }
    const user = await req._session.user()
    if (!user) {
      res.json({
        status: 401
      }).status(401).header('WWW-Authorization', 'Bearer')
      return
    }
    if (user.check(password)) {
      next()
    } else {
      res.json({
        status: 401
      }).status(401)
    }
  }
}