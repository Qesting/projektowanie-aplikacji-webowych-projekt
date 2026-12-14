'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('rulings', {
    id: {
      allowNull: false,
      primaryKey: true,
      type: Sequelize.DataTypes.CHAR(26)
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
    applied_by: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false,
      references: {
        model: {
          tableName: 'users'
        },
        key: 'id'
      }
    },
    reason: {
      type: Sequelize.DataTypes.TEXT,
      allowNull: false
    },
    type: {
      type: Sequelize.DataTypes.ENUM('WARN', 'SUSP', 'BAN'),
      allowNull: false,
    },
    is_active: {
      type: Sequelize.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    active_until: {
      type: Sequelize.DataTypes.DATE,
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
  await queryInterface.dropTable('rulings');
}