'use strict';

const password = require('../../src/security/password');

const ADMIN_SCHOOL_ID = '2099-0008';

module.exports = {
  async up(queryInterface) {
    const db = queryInterface.sequelize;
    const [rows] = await db.query('SELECT 1 FROM users WHERE school_id = :id', {
      replacements: { id: ADMIN_SCHOOL_ID },
    });
    if (rows.length > 0) return;

    await queryInterface.bulkInsert('users', [{
      school_id: ADMIN_SCHOOL_ID,
      full_name: 'Demo Admin',
      email: 'admin@quizspin.test',
      role: 'ADMIN',
      password_hash: await password.hash('Password123!'),
      created_at: new Date(),
    }]);
  },

  async down(queryInterface) {
    await queryInterface.bulkDelete('users', { school_id: ADMIN_SCHOOL_ID }, {});
  },
};