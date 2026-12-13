// database string giver

const databaseString = (): string => {
  const mode = process.env.NODE_ENV;
  const devDb = process.env.DEVELOPMENT_DATABASE_URL;
  const prodDb = process.env.PRODUCTION_DATABASE_URL;

  if (!mode || !devDb || !prodDb) {
    throw new Error("env is not set upped correctly");
  }

  return mode === "development" ? devDb : prodDb;
};

export default databaseString;
