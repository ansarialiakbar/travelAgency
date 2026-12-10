import type { NextFunction, Request, Response } from "express";
import type { CreateTeamUserBody, UpdateTeamUserBody } from "./users.schema";
import { createTeamUser, listTeamUsers, updateTeamUser } from "./users.service";

export async function listTeamUsersHandler(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const users = await listTeamUsers();
    res.status(200).json({ status: "ok", users });
  } catch (err) {
    next(err);
  }
}

export async function createTeamUserHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await createTeamUser(req.body as CreateTeamUserBody);
    res.status(201).json({ status: "ok", user });
  } catch (err) {
    next(err);
  }
}

export async function updateTeamUserHandler(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await updateTeamUser(
      req.params.id,
      req.currentUser!.id,
      req.body as UpdateTeamUserBody
    );
    res.status(200).json({ status: "ok", user });
  } catch (err) {
    next(err);
  }
}
