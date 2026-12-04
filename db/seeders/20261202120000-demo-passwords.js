'use strict';

const password = require('../../src/security/password');

// Every demo account gets the same password, so you can log in as any of them.
// The older seeders insert the placeholder 'not-a-real-hash' (or nothing),
// so this replaces those. Real passwords are never touched.
const DEMO_PASSWORD = 'Password123!';
const PLACEHOLDER = 'not-a-real-hash';

module.exports = {
  async up(queryInterface) {
    const hash = await password.hash(DEMO_PASSWORD);
    await queryInterface.sequelize.query(
      "UPDATE users SET password_hash = :hash WHERE password_hash IS NULL OR password_hash = :placeholder",
      { replacements: { hash, placeholder: PLACEHOLDER } }
    );
    await queryInterface.sequelize.query('UPDATE users SET role = UPPER(role)');
  },

  async down(queryInterface) {
    // The column is NOT NULL, so put the old placeholder back (only on demo accounts).
    await queryInterface.sequelize.query(
      "UPDATE users SET password_hash = :placeholder WHERE school_id LIKE '2099-%'",
      { replacements: { placeholder: PLACEHOLDER } }
    );
  },
};