import {
  type Association,
  type BelongsToGetAssociationMixin,
  type InferAttributes, type InferCreationAttributes, Model, type NonAttribute, Sequelize
} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";
import {User} from "./user.ts";

export class Ruling extends Model<
  InferAttributes<Ruling, { omit: 'user'|'reviewer' }>,
  InferCreationAttributes<Ruling, { omit: 'user'|'reviewer' }>
> {
  declare id: string
  declare userId: string
  declare appliedBy: string
  declare reason: string
  declare type: 'WARN'|'SUSP'|'BAN'
  declare isActive: boolean
  declare activeUntil: string

  declare user: NonAttribute<User>
  declare getUser: BelongsToGetAssociationMixin<User>

  declare reviewer: NonAttribute<User>
  declare getReviewer: BelongsToGetAssociationMixin<User>

  declare static associations: {
    user: Association<Ruling, User>,
    reviewer: Association<Ruling, User>
  }

  static associate() {
    Ruling.belongsTo(User, { targetKey: 'id', foreignKey: 'userId', as: 'user' })
    Ruling.belongsTo(User, { targetKey: 'id', foreignKey: 'appliedBy', as: 'reviewer' })
  }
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
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      defaultValue: true
    },
    activeUntil: {
      type: DataTypes.DATE,
      allowNull: false
    }
  }, {
    sequelize,
    modelName: 'Ruling',
    tableName: 'rulings',
    underscored: true
  });
  return Ruling;
};