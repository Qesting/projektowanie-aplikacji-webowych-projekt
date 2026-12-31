'use strict';

import {monotonicFactory} from "ulid";

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  const users = await queryInterface.select(null, 'users')

  const posts = []
  const ulid = monotonicFactory()

  for (let index = 0; index < 10; ++index) {
    for (let jndex = 0; jndex < 10; ++jndex) {
      posts.push({
        id: ulid(),
        user_id: users[index].id,
        title: `post_${index.toString().padStart(4, '0')}-${jndex.toString().padStart(4, '0')}`,
        content: 'lorem'
      })
    }
  }

  await queryInterface.bulkInsert('posts', posts, {})
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('posts', null, {})
}
