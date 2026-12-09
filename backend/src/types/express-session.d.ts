import "express-session";

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date | string;
}

declare module "express-session" {
  interface SessionData {
    userId?: string;
    role?: string;
    csrfToken?: string;
  }
}

declare global {
  namespace Express {
    interface Request {
      currentUser?: AuthenticatedUser;
    }
  }
}
