'use strict';

import {monotonicFactory} from "ulid";

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  const users = await queryInterface.select(null, 'users')
  const posts = await queryInterface.select(null, 'posts', {limit: 10, order: Sequelize.fn('RANDOM')})
  const comments = await queryInterface.select(null, 'comments', {limit: 10, order: Sequelize.fn('RANDOM')})

  const reports = []
  const ulid = monotonicFactory()

  for (let index = 0; index < 10; index++) {
    const rand = Math.random()
    reports.push({
      id: ulid(),
      reported_by: users[index].id,
      reportable_type: rand > 0.5 ? 'Post' : 'Comment',
      reportable_id: rand > 0.5 ? posts[index].id : comments[index].id,
      reason: 'lorem',
      is_active: true
    })
  }

  await queryInterface.bulkInsert('reports', reports, {})
}

export async function down(queryInterface, Sequelize) {
  await queryInterface.bulkDelete('reports', null, {})
}