import {type InferAttributes, type InferCreationAttributes, Model, Sequelize} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";

export class Ruling extends Model<InferAttributes<Ruling>, InferCreationAttributes<Ruling>> {
  /**
   * Helper method for defining associations.
   * This method is not a part of Sequelize lifecycle.
   * The `models/index` file will call this method automatically.
   */
  static associate(models: any) {
    // define association here
  }

  declare id: string
  declare userId: string
  declare appliedBy: string
  declare reason: string
  declare type: 'WARN'|'SUSP'|'BAN'
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Ruling.init({
    id: {
      type: DataTypes.CHAR(26),
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.CHAR(26),
      allowNull: false
    },
    appliedBy: {
      type: DataTypes.CHAR(26),
      allowNull: false
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM,
      values: ['WARN', 'SUSP', 'BAN']
    }
  }, {
    sequelize,
    modelName: 'Con',
    tableName: 'cons',
    underscored: true
  });
  return Ruling;
};