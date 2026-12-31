import {
  Sequelize,
  Model,
  type InferAttributes,
  type InferCreationAttributes, type CreationOptional, type HasManyGetAssociationsMixin,
  type HasManyAddAssociationMixin, type HasManyRemoveAssociationMixin, type HasManyCreateAssociationMixin,
  type NonAttribute, Association,
} from 'sequelize';

import {type EDataTypes} from "./types/EDataTypes.ts";
import {hash} from "node:crypto";
import {Post} from "./post.ts";
import {Report} from "./report.ts";
import {Ruling} from "./ruling.ts";
import {Comment} from "./comment.ts"

export class User extends Model<
  InferAttributes<User, { omit: 'posts' | 'reportsMade' | 'reportsReviewed' | 'rulingsApplied' | 'rulingsMade' | 'comments' }>,
  InferCreationAttributes<User, { omit: 'posts' | 'reportsMade' | 'reportsReviewed' | 'rulingsApplied' | 'rulingsMade' | 'comments' }>
> {
  declare id: string
  declare username: string
  declare password: string
  declare isMod: boolean|null
  declare createdAt: CreationOptional<Date>
  declare updatedAt: CreationOptional<Date>

  declare getPosts: HasManyGetAssociationsMixin<Post>
  declare addPost: HasManyAddAssociationMixin<Post, string>
  declare removePost: HasManyRemoveAssociationMixin<Post, string>
  declare createPost: HasManyCreateAssociationMixin<Post, 'userId'>

  declare posts: NonAttribute<Post[]>
  
  declare getReportsMade: HasManyGetAssociationsMixin<Report>
  declare addReportMade: HasManyAddAssociationMixin<Report, string>
  declare createReportMade: HasManyCreateAssociationMixin<Report, 'reportedBy'>

  declare reportsMade: NonAttribute<Report[]>
  
  declare getReportsReviewed: HasManyGetAssociationsMixin<Report>
  declare addReportReviewed: HasManyAddAssociationMixin<Report, string>

  declare reportsReviewed: NonAttribute<Report[]>

  declare getRulingsApplied: HasManyGetAssociationsMixin<Ruling>
  declare addRulingApplied: HasManyAddAssociationMixin<Ruling, string>

  declare rulingsApplied: NonAttribute<Ruling[]>

  declare createRulingMade: HasManyCreateAssociationMixin<Ruling, 'appliedBy'>

  declare rulingsMade: NonAttribute<Ruling[]>

  declare comments: NonAttribute<Comment>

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

  declare static associations: {
    posts: Association<User, Post>,
    reportsMade: Association<User, Report>,
    reportsReviewed: Association<User, Report>,
    rulingsApplied: Association<User, Ruling>,
    rulingsMade: Association<User, Ruling>
  }

  static associate() {
    User.hasMany(Post, { sourceKey: 'id', foreignKey: 'userId', as: 'posts' })
    User.hasMany(Comment, { sourceKey: 'id', foreignKey: 'userId', as: 'comments' })
    User.hasMany(Report, { sourceKey: 'id', foreignKey: 'reportedBy', as: 'reportsMade' })
    User.hasMany(Report, { sourceKey: 'id', foreignKey: 'consideredBy', as: 'reportsReviewed' })
    User.hasMany(Ruling, { sourceKey: 'id', foreignKey: 'userId', as: 'rulingsApplied' })
    User.hasMany(Ruling, { sourceKey: 'id', foreignKey: 'appliedBy', as: 'rulingsMade' })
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
    },
    createdAt: DataTypes.DATE,
    updatedAt: DataTypes.DATE
  }, {
    sequelize,
    modelName: 'User',
    tableName: 'users',
    underscored: true
  });
  return User;
};