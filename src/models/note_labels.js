"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class note_labels extends Model {
    static associate() {}
  }

  note_labels.init(
    {
      noteId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: "notes",
          key: "id",
        },
      },
      labelId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        primaryKey: true,
        references: {
          model: "labels",
          key: "id",
        },
      },
    },
    {
      sequelize,
      modelName: "note_labels",
      timestamps: false,
    }
  );

  return note_labels;
};
