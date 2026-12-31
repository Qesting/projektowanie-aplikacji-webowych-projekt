'use strict';

import {monotonicFactory} from "ulid";
import {hash} from "node:crypto";
import {Op} from "sequelize";

/** @type {import('sequelize-cli').Migration} */
export async function up(queryInterface, Sequelize) {
  const ulid = monotonicFactory()
  const user = {
    id: ulid(),
    username: 'mod',
    password: hash('sha256', 'password'),
    is_mod: true
  }
  await queryInterface.insert(null, 'users', user)

  const reports = await queryInterface.select(null, 'reports', {
    where: {
      is_active: {
        [Op.eq]: true
      }
    }
  })

  const rulings = []
  const rulingTypes = ['WARN', 'SUSP', 'BAN']

  for (let index = 0; index < 10; index++) {
    const reportable = (await queryInterface.select(null, reports[index].reportable_type === 'Post' ? 'posts' : 'comments', {
      where: {
        id: {
          [Op.eq]: reports[index].reportable_id
        }
      }
    }))[0]

    rulings.push({
      id: ulid(),
      user_id: reportable.user_id,
      applied_by: user.id,
      reason: 'lorem',
      type: rulingTypes[Math.round(Math.random()*2)],
      is_active: true,
      active_until: Sequelize.literal(`NOW() + '1 day'`)
    })

    queryInterface.bulkUpdate( 'reports', { is_active: false, considered_by: user.id }, {
      id: {
        [Op.eq]: reports[index].id
      }
    })
  }

  await queryInterface.bulkInsert('rulings', rulings, {})
}

  export async function down(queryInterface, Sequelize) {
    const user = (await queryInterface.select(null, 'users', { where: {
      username: {
        [Op.eq]: 'mod'
      }
    } }))[0]

    await queryInterface.bulkDelete('rulings', null, {})
    await queryInterface.bulkUpdate('reports', { is_active: true, considered_by: null }, {
      considered_by: {
        [Op.eq]: user.id
      }
    })
    await queryInterface.bulkDelete('users', {
      id: {
        [Op.eq]: user.id
      }
    })
  }
