'use strict';

import {monotonicFactory} from "ulid";
import {hash} from "node:crypto";

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  const users = []
  const ulid = monotonicFactory()

  for (let index = 0; index < 10; index++) {
    users.push({
      id: ulid(),
      username: `user_${index.toString().padStart(6, '0')}`,
      password: hash('sha256', 'password'),
      is_mod: false,
    })
  }

  await queryInterface.bulkInsert('users', users, {})
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('users', null, {})
}
