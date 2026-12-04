'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.removeConstraint('users', 'ck_users_role');
    // Both spellings are allowed while the old seeders insert lowercase roles.
    await queryInterface.addConstraint('users', {
      type: 'check',
      name: 'ck_users_role',
      fields: ['role'],
      where: { role: { [Sequelize.Op.in]: ['PLAYER', 'HOST', 'ADMIN', 'player', 'host'] } },
    });
    await queryInterface.sequelize.query('UPDATE users SET role = UPPER(role)');
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.STRING(10),
      allowNull: false,
      defaultValue: 'PLAYER',
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.sequelize.query("UPDATE users SET role = 'host' WHERE role = 'ADMIN'");
    await queryInterface.sequelize.query('UPDATE users SET role = LOWER(role)');
    await queryInterface.removeConstraint('users', 'ck_users_role');
    await queryInterface.addConstraint('users', {
      type: 'check',
      name: 'ck_users_role',
      fields: ['role'],
      where: { role: { [Sequelize.Op.in]: ['host', 'player'] } },
    });
    await queryInterface.changeColumn('users', 'role', {
      type: Sequelize.STRING(10),
      allowNull: false,
      defaultValue: 'player',
    });
  },
};