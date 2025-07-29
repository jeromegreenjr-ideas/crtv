import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { storage } from "./storage-v2";

const scryptAsync = promisify(scrypt);

// Authentication schemas
export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
});

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  username: z.string().min(2),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: z.enum(["stakeholder", "director", "project_manager", "producer", "hr"]),
  creativeSpecialization: z.enum([
    "video_editor",
    "graphic_designer", 
    "web_developer",
    "copywriter",
    "ui_ux_designer",
    "motion_graphics_artist",
    "social_media_manager",
    "content_creator",
    "seo_specialist",
    "brand_strategist",
    "photographer",
    "audio_engineer",
    "3d_artist",
    "marketing_analyst"
  ]).optional(),
});

export type LoginData = z.infer<typeof loginSchema>;
export type RegisterData = z.infer<typeof registerSchema>;

// Password utilities
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

export async function comparePasswords(supplied: string, stored: string): Promise<boolean> {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

// Authentication middleware
export function requireAuth(req: Request, res: Response, next: NextFunction) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: "Not authenticated" });
  }
  next();
}

// Extend Express session interface
declare module "express-session" {
  interface SessionData {
    userId: string;
  }
}