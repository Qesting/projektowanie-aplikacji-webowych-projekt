'use strict';
import {
  type Association, BelongsTo,
  type BelongsToGetAssociationMixin, type BelongsToGetAssociationMixinOptions,
  type InferAttributes, type InferCreationAttributes, Model, type NonAttribute, Sequelize
} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";
import {User} from "./user.ts";
import {Post} from "./post.ts";
import {Comment} from "./comment.ts";

export class Report extends Model<
  InferAttributes<Report, { omit: 'reportable'|'reporter'|'resolver' }>,
  InferCreationAttributes<Report, { omit: 'reportable'|'reporter'|'resolver' }>
> {
  declare id: string
  declare reportedBy: string
  declare consideredBy: string|null
  declare isActive: boolean|null
  declare reason: string
  declare reportableType: 'Post'|'Comment'
  declare reportableId: string

  declare getReporter: BelongsToGetAssociationMixin<User>
  declare reporter: NonAttribute<User>

  declare getResolver: BelongsToGetAssociationMixin<User>
  declare resolver: NonAttribute<User>

  declare reportable: NonAttribute<Post|Comment>
  getReportable(options: BelongsToGetAssociationMixinOptions): BelongsToGetAssociationMixin<Post|Comment> {
    // a lot of ts-ignore statements because even using polymorphic relations in the first place
    // is something of a hack
    if (!this.reportableType) {
      // @ts-ignore
      return Promise.resolve(null)
    }
    if (this.reportableType === 'Post') {
      // @ts-ignore
      return this.getPost(options)
    }
    // @ts-ignore
    return this.getComment(options)
  }

  declare getPost: BelongsToGetAssociationMixin<Post>
  declare getComment: BelongsToGetAssociationMixin<Comment>

  declare static associations: {
    reporter: Association<Report, User>,
    resolver: Association<Report, User>,
    reportable: Association<Report, Post|Comment>
  }

  static associate() {
    Report.belongsTo(User, { targetKey: 'id', foreignKey: 'reportedBy', as: 'reporter' })
    Report.belongsTo(User, { targetKey: 'id', foreignKey: 'consideredBy', as: 'resolver' })
    // these two are used under the hood by the polymorphic relation
    Report.belongsTo(Post, { targetKey: 'id', foreignKey: 'reportableId', as: 'post', foreignKeyConstraint: false })
    Report.belongsTo(Comment, { targetKey: 'id', foreignKey: 'reportableId', as: 'comment', foreignKeyConstraint: false })
  }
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
  Report.addHook("afterFind", (findResult: Report[]) => {
    if (!Array.isArray(findResult)) findResult = [findResult]
    for (let index = 0; index < findResult.length; ++index) {
      // @ts-ignore
      if (findResult[index].reportableType === 'Comment' && findResult[index].comment !== undefined) {
        // @ts-ignore
        findResult[index].reportable = findResult[index].comment
        // @ts-ignore
        findResult[index].dataValues.reportable = findResult[index].dataValues.comment
        // @ts-ignore
      } else if (findResult[index].reportableType === 'Post' && findResult[index].post !== undefined) {
        // @ts-ignore
        findResult[index].reportable = findResult[index].post
        // @ts-ignore
        findResult[index].dataValues.reportable = findResult[index].dataValues.post
      }
      // @ts-ignore
      delete findResult[index].comment
      // @ts-ignore
      delete findResult[index].dataValues.comment
      // @ts-ignore
      delete findResult[index].post
      // @ts-ignore
      delete findResult[index].dataValues.post
    }
  })
  return Report;
};