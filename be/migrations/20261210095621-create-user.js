'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('users', {
    id: {
      type: Sequelize.DataTypes.CHAR(26),
      primaryKey: true,
      allowNull: false,
    },
    username: {
      type: Sequelize.DataTypes.STRING,
      allowNull: false,
      unique: true
    },
    password: {
      type: Sequelize.DataTypes.STRING,
      allowNull: false
    },
    is_mod: {
      type: Sequelize.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    created_at: {
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
      type: Sequelize.DataTypes.DATE,
    },
    updated_at: {
      defaultValue: Sequelize.fn('NOW'),
      allowNull: false,
      type: Sequelize.DataTypes.DATE
    }
  });
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('users');
}
