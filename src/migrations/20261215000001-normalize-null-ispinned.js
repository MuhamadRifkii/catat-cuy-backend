"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.sequelize.query(
      `UPDATE "notes" SET "isPinned" = false WHERE "isPinned" IS NULL;`
    );
    await queryInterface.changeColumn("notes", "isPinned", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });
  },

  async down(queryInterface, Sequelize) {
    await queryInterface.changeColumn("notes", "isPinned", {
      type: Sequelize.BOOLEAN,
      allowNull: true,
    });
  },
};
