import connectPgSimple from "connect-pg-simple";
import session from "express-session";
import { pgPool } from "./db";
import { env } from "./env";

const PgSessionStore = connectPgSimple(session);

export const SESSION_COOKIE_NAME = "ew_sid";
const ONE_WEEK_MS = 1000 * 60 * 60 * 24 * 7;

export const sessionMiddleware = session({
  name: SESSION_COOKIE_NAME,
  store: new PgSessionStore({
    pool: pgPool,
    tableName: "sessions",
    createTableIfMissing: false,
  }),
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: ONE_WEEK_MS,
    path: "/",
  },
});
