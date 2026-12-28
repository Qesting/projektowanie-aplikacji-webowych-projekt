'use strict';
import type {EDataTypes} from "./types/EDataTypes.ts";

import {Sequelize, Model, type InferAttributes, type InferCreationAttributes, type ForeignKey} from 'sequelize';

export class Comment extends Model<InferAttributes<Comment>, InferCreationAttributes<Comment>> {
  declare id: string
  declare userId: string
  declare postId: string
  declare parentId: ForeignKey<Comment>
  declare content: string

   // parent is not retrieved from database — only a link to the parent will appear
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