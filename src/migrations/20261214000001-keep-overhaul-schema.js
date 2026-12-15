"use strict";

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const tableInfo = await queryInterface.describeTable("notes");

    if (!tableInfo.clientId) {
      await queryInterface.addColumn("notes", "clientId", {
        type: Sequelize.STRING,
        allowNull: true,
      });
    }
    if (!tableInfo.noteType) {
      await queryInterface.addColumn("notes", "noteType", {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "text",
      });
    }
    if (!tableInfo.checklistItems) {
      await queryInterface.addColumn("notes", "checklistItems", {
        type: Sequelize.JSONB,
        allowNull: false,
        defaultValue: [],
      });
    }
    if (!tableInfo.color) {
      await queryInterface.addColumn("notes", "color", {
        type: Sequelize.STRING,
        allowNull: false,
        defaultValue: "default",
      });
    }
    if (!tableInfo.isArchived) {
      await queryInterface.addColumn("notes", "isArchived", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
    }
    if (!tableInfo.isTrashed) {
      await queryInterface.addColumn("notes", "isTrashed", {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      });
    }
    if (!tableInfo.trashedAt) {
      await queryInterface.addColumn("notes", "trashedAt", {
        type: Sequelize.DATE,
        allowNull: true,
      });
    }
    if (!tableInfo.position) {
      await queryInterface.addColumn("notes", "position", {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      });
    }

    await queryInterface.changeColumn("notes", "title", {
      type: Sequelize.STRING,
      allowNull: true,
      defaultValue: "",
    });
    await queryInterface.changeColumn("notes", "content", {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: "",
    });
    await queryInterface.changeColumn("notes", "iv", {
      type: Sequelize.STRING,
      allowNull: true,
    });

    // Normalize legacy NULL isPinned values to false
    await queryInterface.sequelize.query(
      `UPDATE "notes" SET "isPinned" = false WHERE "isPinned" IS NULL;`
    );
    await queryInterface.changeColumn("notes", "isPinned", {
      type: Sequelize.BOOLEAN,
      allowNull: false,
      defaultValue: false,
    });

    await queryInterface.createTable("labels", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "users", key: "id" },
        onDelete: "CASCADE",
      },
      clientId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      name: {
        type: Sequelize.STRING,
        allowNull: false,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    await queryInterface.createTable("note_labels", {
      noteId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: { model: "notes", key: "id" },
        onDelete: "CASCADE",
      },
      labelId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: { model: "labels", key: "id" },
        onDelete: "CASCADE",
      },
    });

    await queryInterface.createTable("note_images", {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER,
      },
      noteId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: "notes", key: "id" },
        onDelete: "CASCADE",
      },
      clientId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      url: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      publicId: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      mimeType: {
        type: Sequelize.STRING,
        allowNull: true,
      },
      width: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      height: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      size: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      order: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
      },
    });

    // Drop sarans table if present
    try {
      await queryInterface.dropTable("sarans");
    } catch {
      // Ignore if sarans table does not exist
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("note_images");
    await queryInterface.dropTable("note_labels");
    await queryInterface.dropTable("labels");
  },
};
