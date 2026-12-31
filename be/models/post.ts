import {
  Sequelize,
  Model,
  type InferAttributes,
  type InferCreationAttributes,
  type ForeignKey,
  type CreationOptional, type NonAttribute, type HasManyGetAssociationsMixin, type HasManyAddAssociationMixin,
  type HasManyCreateAssociationMixin, type Association
} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";
import {User} from "./user.ts";
import {Comment} from "./comment.ts";
import {Report} from "./report.ts";

export class Post extends Model<
  InferAttributes<Post, { omit: 'user'|'comments' }>,
  InferCreationAttributes<Post, { omit: 'user'|'comments' }>
> {
  declare id: string
  declare userId: ForeignKey<User['id']>
  declare title: string
  declare content: string
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare user: NonAttribute<User>

  declare getComments: HasManyGetAssociationsMixin<Comment>
  declare addComment: HasManyAddAssociationMixin<Comment, string>
  declare createComment: HasManyCreateAssociationMixin<Comment, 'postId'>

  declare comments: NonAttribute<Comment[]>

  declare static associations: {
    comments: Association<Post, Comment>
  }

  static associate() {
    Post.belongsTo(User, { targetKey: 'id', foreignKey: 'userId', as: 'user' })
    Post.hasMany(Comment, { sourceKey: 'id', foreignKey: 'postId', as: 'comments' })
    Post.hasMany(Report, {
      sourceKey: 'id',
      foreignKey: 'reportableId',
      as: 'reports',
      foreignKeyConstraint: false,
      scope: {
        reportableType: 'Post'
      }
    })
  }
}

export default (sequelize: Sequelize, DataTypes: EDataTypes) => {
  Post.init({
    id: {
      type: DataTypes.CHAR(26),
      primaryKey: true,
      allowNull: false
    },
    userId: {
      type: DataTypes.CHAR(26),
      allowNull: false
    },
    title: {
      type: DataTypes.STRING,
      allowNull: false
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'Post',
    tableName: 'posts',
    underscored: true
  });
  return Post;
};