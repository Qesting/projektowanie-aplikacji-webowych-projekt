'use strict';

import {monotonicFactory} from "ulid";

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  const posts = await queryInterface.select(null, 'posts')

  const comments = []
  const ulid = monotonicFactory()

  for (let index = 0; index < 100; index++) {
    comments.push({
      id: ulid(),
      user_id: posts[index].user_id,
      post_id: posts[index].id,
      content: 'lorem'
    })
  }

  await queryInterface.bulkInsert('comments', comments, {})
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('comments', null, {})
}
