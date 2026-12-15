"use strict";
const { Model } = require("sequelize");

module.exports = (sequelize, DataTypes) => {
  class labels extends Model {
    static associate(models) {
      labels.belongsToMany(models.notes, {
        through: models.note_labels,
        as: "notes",
        foreignKey: "labelId",
        otherKey: "noteId",
      });
    }
  }

  labels.init(
    {
      userId: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
      clientId: {
        type: DataTypes.STRING,
        allowNull: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
    },
    {
      sequelize,
      modelName: "labels",
    }
  );

  return labels;
};
