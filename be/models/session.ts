import {type InferAttributes, type InferCreationAttributes, Model, Sequelize} from "sequelize";
import {type EDataTypes} from "./types/EDataTypes.ts";

export class Session extends Model<InferAttributes<Session>, InferCreationAttributes<Session>> {
  static associate(models: any) {

  }

  declare key: string
  declare userId: string
  declare ipAddress: string
  declare userAgent: string
  declare payload: string
  declare lastActivity: number
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Session.init({
    key: {
      type: DataTypes.CHAR(64),
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.ULID,
      allowNull: false
    },
    ipAddress: {
      type: DataTypes.CHAR(45),
      allowNull: false,
      validate: {
        isIPv4: true
      }
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    payload: {
      type: DataTypes.JSON
    },
    lastActivity: {
      type: DataTypes.INTEGER,
      allowNull: false,
      get(): Date {
        return new Date(this.getDataValue('lastActivity'))
      },
      set(value: Date|number) {
        this.setDataValue('lastActivity', typeof value === 'number' ? value : value.getTime())
      }
    }
  }, {
    sequelize,
    modelName: 'Session',
    tableName: 'sessions',
    underscored: true
  })

  return Session
}