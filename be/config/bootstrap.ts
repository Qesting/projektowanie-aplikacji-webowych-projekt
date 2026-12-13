import fs from "node:fs"

console.log("Running sequelize-cli config bootstrap script")

const env = {
    dbHost: process.env.DB_HOST,
    dbUser: process.env.DB_USER,
    dbPassword: process.env.DB_PASSWORD,
    dbName: process.env.DB_NAME,
    dbPort: process.env.DB_PORT
}

const config = {
    development: {
        username: env.dbUser,
        password: env.dbPassword || null,
        database: env.dbName,
        host: env.dbHost,
        port: env.dbPort,
        dialect: "postgres"
    },
    test: {
        username: env.dbUser,
        password: env.dbPassword || null,
        database: env.dbName,
        host: env.dbHost,
        port: env.dbPort,
        dialect: "postgres"
    },
    production: {
        username: env.dbUser,
        password: env.dbPassword || null,
        database: env.dbName,
        host: env.dbHost,
        port: env.dbPort,
        dialect: "postgres"
    }
}

try {
    fs.writeFileSync("config/config.json", JSON.stringify(config))
    console.log("Config file written")
} catch (e) {
    console.error("Could not write config file: ", e)
} finally {
    console.log("Exiting")
}