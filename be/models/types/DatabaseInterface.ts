import Sequelize from "sequelize";
import {User} from "../user.ts";
import {type EDataTypes} from "./EDataTypes.ts";
import type {Post} from "../post.ts";
import type {Comment} from "../comment.ts";
import type {Report} from "../report.ts";
import type {Ruling} from "../ruling.ts";
import type {Session} from "../session.ts";

export type DatabaseInterface = {
  sequelize: Sequelize.Sequelize,
  Sequelize: typeof Sequelize
  models: {
    User: typeof User,
    Post: typeof Post,
    Comment: typeof Comment,
    Report: typeof Report,
    Ruling: typeof Ruling,
    Session: typeof Session
  },
  dataTypes: EDataTypes
}