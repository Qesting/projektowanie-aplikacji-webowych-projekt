import {
  Sequelize,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
} from 'sequelize';

import {type EDataTypes} from "./types/EDataTypes.ts";
import {hash} from "node:crypto";

export class User extends Model<InferAttributes<User>, InferCreationAttributes<User>> {
  declare id: string
  declare username: string
  declare password: string
  declare isMod: boolean|null

  /**
   * Overridden to hide the password
   */
  toJSON<T extends InferAttributes<User>>(): T {
    const val = {...this.get()}
    //@ts-ignore
    delete val.password
    return val as T
  }

  /**
   * Check if given password is equal to the user's
   *
   * @param passwd
   */
  check(passwd: string): boolean {
    return hash('sha256', passwd) === this.password
  }
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {

  User.init({
    id: {
      type: DataTypes.ULID,
      allowNull: true,
      primaryKey: true,
    },
    username: {
      type: DataTypes.STRING,
      allowNull: false
    },
    password: {
      type: DataTypes.STRING,
      allowNull: false,

      set(value: string) {
        this.setDataValue('password', hash('sha256', value))
      }
    },
    isMod: {
      type: DataTypes.BOOLEAN,
      defaultValue: false
    }
  }, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    underscored: true
  });
  return User;
};