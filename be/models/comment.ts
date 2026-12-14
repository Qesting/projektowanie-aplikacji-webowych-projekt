'use strict';
import type {EDataTypes} from "./types/EDataTypes.ts";

import {Sequelize, Model, type InferAttributes, type InferCreationAttributes} from 'sequelize';

export class Comment extends Model<InferAttributes<Comment>, InferCreationAttributes<Comment>> {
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
  declare postId: string
  declare parentId: string|null
  declare content: string
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Comment.init({
    id: {
      type: DataTypes.CHAR(26),
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.CHAR(26),
      allowNull: false
    },
    postId: {
      type: DataTypes.CHAR(26),
      allowNull: false
    },
    parentId: {
      type: DataTypes.CHAR(26)
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Comment',
    tableName: 'comments',
    underscored: true
  });
  return Comment;
};