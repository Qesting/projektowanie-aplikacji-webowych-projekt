'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('posts', {
    id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false,
      primaryKey: true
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
    title: {
      type: Sequelize.DataTypes.STRING,
      allowNull: false
    },
    content: {
      type: Sequelize.DataTypes.TEXT,
      allowNull: false
    },
    created_at: {
      type: Sequelize.DataTypes.DATE,
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
    },
    updated_at: {
      type: Sequelize.DataTypes.DATE,
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
    }
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('posts');
}