import type Request from "../session/Request.ts"
import { type Response } from "express"

export default function rejectIfNotMod() {
  return async (req: Request, res: Response, next: Function) => {
    const user = await req._session.user()
    if (user?.isMod) {
      next()
    } else {
      res.json({
        status: 403
      }).status(403)
    }
  }
}