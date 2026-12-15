require("dotenv").config();

const pgConfig = {
  username: process.env.NEONUSER || process.env.PGUSER,
  password: process.env.NEONPASSWORD || process.env.PGPASSWORD,
  database: process.env.NEONDATABASE || process.env.PGDATABASE,
  host: process.env.NEONHOST || process.env.PGHOST,
  dialect: "postgres",
  dialectOptions: {
    ssl: {
      require: true,
      rejectUnauthorized: false,
    },
  },
};

const config = {
  development: {
    username: process.env.PGUSER,
    password: process.env.PGPASSWORD,
    database: process.env.PGDATABASE,
    host: process.env.PGHOST,
    dialect: "postgres",
    dialectOptions: {
      ssl: {
        require: true,
        rejectUnauthorized: false,
      },
    },
  },
  production: pgConfig,
};

module.exports = config;
