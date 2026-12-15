"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class note_images extends Model {
    static associate(models) {
      note_images.belongsTo(models.notes, {
        foreignKey: "noteId",
        onDelete: "CASCADE",
      });
    }
  }

  note_images.init(
    {
      noteId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "notes",
          key: "id",
        },
      },
      clientId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      url: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      publicId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      mimeType: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      width: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      height: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      size: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      order: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
      },
    },
    {
      sequelize,
      modelName: "note_images",
    }
  );

  return note_images;
};
