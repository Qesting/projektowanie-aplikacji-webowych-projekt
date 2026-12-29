import type Request from "../session/Request.ts"
import { type Response } from "express"

export default function rejectIfNotAuthenticated() {
  return (req: Request, res: Response, next: Function) => {
    if (req._session.id()) {
      next()
    } else {
      res.json({
        status: 403
      }).status(403)
    }
  }
}