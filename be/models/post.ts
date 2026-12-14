import {Sequelize, Model, type InferAttributes, type InferCreationAttributes} from 'sequelize';
import type {EDataTypes} from "./types/EDataTypes.ts";

export class Post extends Model<InferAttributes<Post>, InferCreationAttributes<Post>> {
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
  declare title: string
  declare content: string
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
    }
  }, {
    sequelize,
    modelName: 'Post',
    tableName: 'posts',
    underscored: true
  });
  return Post;
};