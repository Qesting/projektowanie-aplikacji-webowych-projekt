'use strict';

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  await queryInterface.createTable('reports', {
    id: {
      allowNull: false,
      primaryKey: true,
      type: Sequelize.DataTypes.CHAR(26)
    },
    reported_by: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false,
      references: {
        model: {
          tableName: 'users'
        },
        key: 'id'
      }
    },
    considered_by: {
      type: Sequelize.DataTypes.CHAR(26),
      references: {
        model: {
          tableName: 'users'
        },
        key: 'id'
      }
    },
    is_active: {
      type: Sequelize.DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    reason: {
      type: Sequelize.DataTypes.TEXT,
      allowNull: false
    },
    reportable_id: {
      type: Sequelize.DataTypes.CHAR(26),
      allowNull: false
    },
    reportable_type: {
      type: Sequelize.DataTypes.ENUM('Post', 'Comment'),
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
  await queryInterface.dropTable('reports');
}
