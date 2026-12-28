'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('sessions', {
    token: {
      type: Sequelize.DataTypes.CHAR(64),
      primaryKey: true,
      allowNull: false
    },
    user_id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: true,
      references: {
        model: {
          tableName: 'users'
        },
        key: 'id'
      }
    },
    ip_address: {
      type: Sequelize.DataTypes.CHAR(45),
      allowNull: false
    },
    user_agent: {
      type: Sequelize.DataTypes.TEXT,
      allowNull: false
    },
    payload: {
      type: Sequelize.DataTypes.JSON
    },
    last_activity: {
      type: Sequelize.DataTypes.BIGINT,
      allowNull: false,
      defaultValue: Sequelize.literal(`EXTRACT(epoch FROM NOW())::integer`)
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
  })
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.dropTable('sessions')
}
