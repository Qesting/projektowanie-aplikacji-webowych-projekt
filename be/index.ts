import { type Response } from "express"
import express, { type Express } from "./session/Express.ts";
import cors from "cors"
import morgan from "morgan"
import type Request from "./session/Request.ts"

import db, {reportIncludeReportable} from "./models/_index.ts"
import {Op} from "sequelize";
import SessionInterface from "./session/SessionInterface.ts";

const app: Express = express(db)
app.dbi = db
// @ts-ignore
app.use([cors(), morgan("combined"), SessionInterface.middleware()])

// all the routes having @ts-ignore is because TypeScript gets a bit confused by inheritance here
// @ts-ignore
app.get("/", (_: Request, res: Response) => {
  res.json({
    message: "Witaj, świecie!",
    status: 200
  })
})

// @ts-ignore
app.get("/login", async (req: Request, res: Response) => {
  const user = await db.models.User.findOne({where: {
    username: {
      [Op.eq]: 'mod'
    }
  }})
  if (!user || !user.check('password')) {
    res.status(500)
    return
  }
  try {
    const sessionDesc = db.models.Session.make(req, user)
    sessionDesc.session = await sessionDesc.session.save()
    res.json({status: 200, token: sessionDesc.token})
  } catch (e) {
    res.status(500)
    res.json({error: 'An error occurred', status: 500})
  }
})

app.listen(3000)