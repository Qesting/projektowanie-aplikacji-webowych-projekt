import Sequelize, {DataTypes, type Options, Utils} from "sequelize";

import process from 'process';
import config from './../config/config.json' with {type: 'json'}

import User from './user.ts'
import Post from "./post.ts"
import Comment from "./comment.ts"
import Report from "./report.ts"
import Ruling from "./ruling.ts"
import Session from "./session.ts"

import {isValid} from "ulid";
import {type EDataTypes} from "./types/EDataTypes.ts";
import {type DatabaseInterface} from "./types/DatabaseInterface.ts";

// @ts-ignore
const env: 'development' | 'test' | 'production' = process.env.NODE_ENV || 'development';

const cfg = config[env]

const sequelize = new Sequelize.Sequelize(cfg.database, cfg.username, cfg.password, cfg as unknown as Options)

class ULID extends DataTypes.ABSTRACT {
  toSql(): string {
    return 'CHAR(26)'
  }
  validate(value: string): boolean {
    return isValid(value)
  }
}

ULID.prototype.key = 'ULID'
ULID.key = 'ULID'

const dt = DataTypes as EDataTypes
// @ts-ignore
dt.ULID = Utils.classToInvokable(ULID)

const db: DatabaseInterface = {
  models: {
    User: User(sequelize, dt),
    Post: Post(sequelize, dt),
    Comment: Comment(sequelize, dt),
    Report: Report(sequelize, dt),
    Ruling: Ruling(sequelize, dt),
    Session: Session(sequelize, dt)
  },
  sequelize: sequelize,
  Sequelize: Sequelize,
  dataTypes: dt
}

db.models.User.associate()
db.models.Post.associate()
db.models.Comment.associate()
db.models.Report.associate()
db.models.Ruling.associate()
db.models.Session.associate()

export const reportIncludeReportable = [{ model: db.models.Post, as: 'post' }, { model: db.models.Comment, as: 'comment'}]

export default db
