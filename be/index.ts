import express, { type Express, type Request, type Response } from "express"
import cors from "cors"
import morgan from "morgan"

const app: Express = express()

app.use([cors(), morgan("combined")])

app.get("/", (_: Request, res: Response) => {
    res.json({
        message: "Witaj, świecie!",
        status: 200
    })
})

app.listen(3000)