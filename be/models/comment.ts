'use strict';
import type {EDataTypes} from "./types/EDataTypes.ts";

import {
  Sequelize,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type ForeignKey,
  type Association, type CreationOptional
} from 'sequelize';
import {User} from "./user.ts";
import {Post} from "./post.ts";
import {Report} from "./report.ts";

export class Comment extends Model<InferAttributes<Comment>, InferCreationAttributes<Comment>> {
  declare id: string
  declare userId: string
  declare postId: string
  declare parentId: CreationOptional<string>
  declare content: string

  // parent is not retrieved from database — only a link to the parent will appear
  declare static associations: {
    post: Association<Comment, Post>,
    user: Association<Comment, User>,
    reports: Association<Comment, Report>
  }

  static associate() {
    Comment.belongsTo(Post, { targetKey: 'id', foreignKey: 'postId', as: 'post' })
    Comment.belongsTo(User, { targetKey: 'id', foreignKey: 'userId', as: 'user' })
    Comment.hasMany(Report, {
      sourceKey: 'id',
      foreignKey: 'reportableId',
      as: 'reports',
      foreignKeyConstraint: false,
      scope: {
        reportableType: 'Comment'
      }
    })
  }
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