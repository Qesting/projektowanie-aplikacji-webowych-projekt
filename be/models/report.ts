'use strict';
import {Model, Sequelize} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";

export class Report extends Model {
  /**
   * Helper method for defining associations.
   * This method is not a part of Sequelize lifecycle.
   * The `models/index` file will call this method automatically.
   */
  static associate(models: any) {
    // define association here
  }

  declare id: string
  declare reportedBy: string
  declare consideredBy: string|null
  declare isActive: boolean|null
  declare reason: string
  declare reportableType: 'Post'|'Comment'
  declare reportableId: string
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Report.init({
    id: {
      primaryKey: true,
      allowNull: false,
      type: DataTypes.ULID
    },
    reportedBy: {
      type: DataTypes.ULID,
      allowNull: false
    },
    consideredBy: {
      type: DataTypes.ULID
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    reason: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    reportableId: {
      type: DataTypes.ULID,
      allowNull: false
    },
    reportableType: {
      type: DataTypes.ENUM('Post', 'Comment'),
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Report',
    tableName: 'reports',
    underscored: true
  });
  return Report;
};