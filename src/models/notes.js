"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class notes extends Model {
    static associate(models) {
      notes.hasMany(models.note_images, {
        as: "images",
        foreignKey: "noteId",
        onDelete: "CASCADE",
      });
      notes.belongsToMany(models.labels, {
        through: models.note_labels,
        as: "labels",
        foreignKey: "noteId",
        otherKey: "labelId",
      });
    }
  }

  notes.init(
    {
      clientId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: true,
        defaultValue: "",
      },
      content: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: "",
      },
      iv: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      noteType: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "text",
      },
      checklistItems: {
        type: DataTypes.JSONB,
        allowNull: false,
        defaultValue: [],
      },
      color: {
        type: DataTypes.STRING,
        allowNull: false,
        defaultValue: "default",
      },
      isPinned: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      isArchived: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      isTrashed: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
      trashedAt: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      position: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
      userId: {
        type: DataTypes.INTEGER,
        references: {
          model: "users",
          key: "id",
        },
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "notes",
    }
  );

  return notes;
};
