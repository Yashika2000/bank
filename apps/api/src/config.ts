export const config = {
  port: Number(process.env.PORT ?? 3000),
  host: process.env.HOST ?? (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1"),
  dbPath: process.env.DB_PATH ?? "bank.db",
  isProd: process.env.NODE_ENV === "production",
};
