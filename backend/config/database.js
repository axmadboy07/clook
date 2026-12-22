const { Sequelize } = require("sequelize");
const pg = require("pg");
require("dotenv").config();

const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
const hasDbParams = Boolean(
    process.env.DB_NAME &&
    process.env.DB_USER &&
    process.env.DB_HOST
);
const isDatabaseConfigured = hasDatabaseUrl || hasDbParams;

const dbHost = process.env.DB_HOST || "localhost";
const isLocalUrl =
    hasDatabaseUrl &&
    (process.env.DATABASE_URL.includes("localhost") ||
        process.env.DATABASE_URL.includes("127.0.0.1"));
const useSsl =
    process.env.DB_SSL === "true" ||
    (hasDatabaseUrl && !isLocalUrl && process.env.DB_SSL !== "false") ||
    (dbHost !== "localhost" && dbHost !== "127.0.0.1" && process.env.DB_SSL !== "false");

const commonOptions = {
    dialect: "postgres",
    dialectModule: pg,
    logging: false,
    ...(useSsl
        ? {
              dialectOptions: {
                  ssl: {
                      require: true,
                      rejectUnauthorized: false,
                  },
              },
          }
        : {}),
};

const sequelize = hasDatabaseUrl
    ? new Sequelize(process.env.DATABASE_URL, commonOptions)
    : new Sequelize(
          process.env.DB_NAME || "backend",
          process.env.DB_USER || "postgres",
          process.env.DB_PASSWORD || "",
          {
              ...commonOptions,
              host: dbHost,
              port: process.env.DB_PORT || 5432,
          }
      );

sequelize.isDatabaseConfigured = isDatabaseConfigured;

module.exports = sequelize;
