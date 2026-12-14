'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('comments', {
    id: {
      type: Sequelize.DataTypes.CHAR(26),
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false,
      references: {
        model: {
          tableName: 'users'
        },
        key: 'id'
      }
    },
    post_id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false,
      references: {
        model: {
          tableName: 'posts'
        },
        key: 'id'
      }
    },
    parent_id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: true,
      references: {
        model: {
          tableName: 'comments'
        },
        key: 'id'
      }
    },
    content: {
      type: Sequelize.DataTypes.TEXT,
      allowNull: false
    },
    created_at: {
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
      type: Sequelize.DataTypes.DATE
    },
    updated_at: {
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
      type: Sequelize.DataTypes.DATE
    }
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('comments');
}