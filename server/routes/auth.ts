import { Router } from "express";
import { z } from "zod";
import { authService } from "../auth/authService";
import { storageV2 as storage } from "../storage-v2";
import { isAuthenticated } from "../replitAuth";

const router = Router();

// Registration schema
const registerSchema = z.object({
  username: z.string().min(3).max(50),
  email: z.string().email(),
  password: z.string().min(6),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  role: z.enum(["stakeholder", "director", "project_manager", "producer", "hr"]).default("stakeholder"),
});

// Login schema
const loginSchema = z.object({
  usernameOrEmail: z.string(),
  password: z.string(),
});

// Register endpoint
router.post("/register", async (req, res) => {
  try {
    const validated = registerSchema.parse(req.body);
    
    // Check if user already exists
    const existingUser = await authService.checkUserExists(validated.email) || 
                        await authService.checkUserExists(validated.username);
    
    if (existingUser) {
      return res.status(400).json({ 
        message: "User with this email or username already exists" 
      });
    }

    // Create user
    const user = await authService.createUserWithPassword(validated);
    
    // Link any anonymous submissions to this user
    if (validated.email) {
      await authService.linkAnonymousSubmission(validated.email, user.id);
    }

    // Create user session (for username/password auth)
    (req as any).session.userId = user.id;
    (req as any).session.authMethod = "username_password";

    // Return user without password hash
    const { passwordHash, ...userResponse } = user;
    res.status(201).json({ user: userResponse });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid registration data", 
        errors: error.errors 
      });
    }
    console.error("Error registering user:", error);
    res.status(500).json({ message: "Failed to register user" });
  }
});

// Login endpoint
router.post("/login", async (req, res) => {
  try {
    const { usernameOrEmail, password } = loginSchema.parse(req.body);
    
    // Try to authenticate by username first, then email
    let user = await authService.authenticateUser(usernameOrEmail, password);
    
    if (!user) {
      // Try by email if username failed
      const userByEmail = await authService.getUserByEmail(usernameOrEmail);
      if (userByEmail && userByEmail.passwordHash) {
        const isValid = await authService.verifyPassword(password, userByEmail.passwordHash);
        if (isValid) {
          user = userByEmail;
        }
      }
    }

    if (!user) {
      return res.status(401).json({ message: "Invalid credentials" });
    }

    // Create user session
    (req as any).session.userId = user.id;
    (req as any).session.authMethod = "username_password";

    // Return user without password hash
    const { passwordHash, ...userResponse } = user;
    res.json({ user: userResponse });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid login data", 
        errors: error.errors 
      });
    }
    console.error("Error logging in user:", error);
    res.status(500).json({ message: "Failed to login" });
  }
});

// Logout endpoint
router.post("/logout", (req, res) => {
  (req as any).session.destroy((err: any) => {
    if (err) {
      console.error("Error destroying session:", err);
      return res.status(500).json({ message: "Failed to logout" });
    }
    res.json({ message: "Logged out successfully" });
  });
});

// Check authentication status
router.get("/user", async (req, res) => {
  try {
    const session = (req as any).session;
    
    // Check both Replit auth and username/password auth
    if (session?.userId) {
      // Username/password auth
      const user = await storage.getUser(session.userId);
      if (user) {
        const { passwordHash, ...userResponse } = user;
        return res.json(userResponse);
      }
    }
    
    // Check Replit auth
    if ((req as any).user) {
      const replitUser = (req as any).user;
      const userId = replitUser.claims?.sub;
      if (userId) {
        const user = await storage.getUser(userId);
        if (user) {
          return res.json(user);
        }
      }
    }
    
    return res.status(401).json({ message: "Not authenticated" });
  } catch (error) {
    console.error("Error checking auth status:", error);
    res.status(500).json({ message: "Failed to check authentication" });
  }
});

// Check for anonymous submissions by email
router.post("/check-anonymous", async (req, res) => {
  try {
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ message: "Email is required" });
    }

    const submissions = await storage.getAnonymousSubmissionsByEmail(email);
    res.json({ 
      hasSubmissions: submissions.length > 0,
      submissions: submissions.map(s => ({
        ideaTitle: s.ideaTitle,
        ideaDescription: s.ideaDescription,
        submittedAt: s.createdAt,
      }))
    });
  } catch (error) {
    console.error("Error checking anonymous submissions:", error);
    res.status(500).json({ message: "Failed to check submissions" });
  }
});

export default router;