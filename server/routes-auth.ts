import { Express, Request, Response } from "express";
import session from "express-session";
import { v4 as uuidv4 } from "uuid";
import { 
  loginSchema, 
  registerSchema, 
  hashPassword, 
  comparePasswords, 
  requireAuth 
} from "./auth-v2";

// Re-export requireAuth for use in other modules
export { requireAuth };
import { storage } from "./storage-v2";

export function setupAuthRoutes(app: Express) {
  // Session middleware
  app.use(session({
    secret: process.env.SESSION_SECRET || "dev-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      httpOnly: true,
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
  }));

  // Register endpoint
  app.post("/api/auth/register", async (req: Request, res: Response) => {
    try {
      const validatedData = registerSchema.parse(req.body);
      
      // Check if user already exists
      const existingUser = await storage.getUserByEmail(validatedData.email);
      if (existingUser) {
        return res.status(400).json({ message: "User already exists with this email" });
      }

      // Check username
      if (validatedData.username) {
        const existingUsername = await storage.getUserByUsername(validatedData.username);
        if (existingUsername) {
          return res.status(400).json({ message: "Username already taken" });
        }
      }

      // Hash password and create user
      const passwordHash = await hashPassword(validatedData.password);
      const userId = uuidv4();

      const userData = {
        id: userId,
        email: validatedData.email,
        username: validatedData.username,
        passwordHash,
        authMethod: "username_password" as const,
        firstName: validatedData.firstName,
        lastName: validatedData.lastName,
        role: validatedData.role,
        creativeSpecialization: validatedData.creativeSpecialization,
        onboardingCompleted: true, // Since they completed onboarding first
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const user = await storage.upsertUser(userData);

      // Set session and save explicitly
      req.session.userId = user.id;
      
      // Save session and send response
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Session creation failed" });
        }
        
        // Remove password hash from response
        const { passwordHash: _, ...userResponse } = user;
        res.status(201).json(userResponse);
      });
    } catch (error: any) {
      console.error("Registration error:", error);
      res.status(400).json({ message: error.message || "Registration failed" });
    }
  });

  // Login endpoint
  app.post("/api/auth/login", async (req: Request, res: Response) => {
    try {
      const validatedData = loginSchema.parse(req.body);
      
      // Find user
      const user = await storage.getUserByEmail(validatedData.email);
      if (!user || !user.passwordHash) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Verify password
      const isValidPassword = await comparePasswords(validatedData.password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Invalid email or password" });
      }

      // Set session and save explicitly
      req.session.userId = user.id;
      
      // Save session and send response
      req.session.save((err) => {
        if (err) {
          console.error("Session save error:", err);
          return res.status(500).json({ message: "Session creation failed" });
        }
        
        // Remove password hash from response
        const { passwordHash: _, ...userResponse } = user;
        res.json(userResponse);
      });
    } catch (error: any) {
      console.error("Login error:", error);
      res.status(400).json({ message: error.message || "Login failed" });
    }
  });

  // Logout endpoint
  app.post("/api/auth/logout", (req: Request, res: Response) => {
    req.session.destroy((err) => {
      if (err) {
        return res.status(500).json({ message: "Logout failed" });
      }
      res.clearCookie("connect.sid");
      res.json({ message: "Logged out successfully" });
    });
  });

  // Get current user endpoint
  app.get("/api/auth/user", requireAuth, async (req: Request, res: Response) => {
    try {
      const user = await storage.getUser(req.session.userId!);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }

      // Remove password hash from response
      const { passwordHash: _, ...userResponse } = user;
      res.json(userResponse);
    } catch (error: any) {
      console.error("Get user error:", error);
      res.status(500).json({ message: "Failed to get user" });
    }
  });
}