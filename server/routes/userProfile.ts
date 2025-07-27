import { Router } from "express";
import { storageV2 as storage } from "../storage-v2";
import { isAuthenticated } from "../replitAuth";
import { z } from "zod";
import { insertUserProfileSchema } from "@shared/schema";

const router = Router();

// Get user profile
router.get("/user-profile/:userId", isAuthenticated, async (req: any, res) => {
  try {
    const { userId } = req.params;
    const requestingUserId = req.user.claims.sub;
    
    // Users can view their own profile or public profiles
    const profile = await storage.getUserProfile(userId);
    
    if (!profile) {
      // Create profile on first access
      if (userId === requestingUserId) {
        const newProfile = await storage.ensureUserProfile(userId);
        return res.json(newProfile);
      }
      return res.status(404).json({ message: "Profile not found" });
    }
    
    // Check if profile is public or own profile
    if (!profile.isPublic && userId !== requestingUserId) {
      return res.status(403).json({ message: "This profile is private" });
    }
    
    res.json(profile);
  } catch (error) {
    console.error("Error fetching user profile:", error);
    res.status(500).json({ message: "Failed to fetch user profile" });
  }
});

// Create user profile (auto-triggered after first idea submission)
router.post("/user-profile", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    
    // Check if profile already exists
    const existingProfile = await storage.getUserProfile(userId);
    if (existingProfile) {
      return res.status(400).json({ message: "Profile already exists" });
    }
    
    // Validate request body
    const validated = insertUserProfileSchema.parse({
      ...req.body,
      userId,
    });
    
    const profile = await storage.createUserProfile(validated);
    res.status(201).json(profile);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid profile data", 
        errors: error.errors 
      });
    }
    console.error("Error creating user profile:", error);
    res.status(500).json({ message: "Failed to create user profile" });
  }
});

// Update user profile
router.patch("/user-profile/:userId", isAuthenticated, async (req: any, res) => {
  try {
    const { userId } = req.params;
    const requestingUserId = req.user.claims.sub;
    
    // Users can only update their own profile
    if (userId !== requestingUserId) {
      return res.status(403).json({ message: "You can only update your own profile" });
    }
    
    // Check if profile exists
    const existingProfile = await storage.getUserProfile(userId);
    if (!existingProfile) {
      return res.status(404).json({ message: "Profile not found" });
    }
    
    // Validate update data
    const updateSchema = insertUserProfileSchema.partial();
    const validated = updateSchema.parse(req.body);
    
    const updatedProfile = await storage.updateUserProfile(userId, validated);
    res.json(updatedProfile);
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({ 
        message: "Invalid profile data", 
        errors: error.errors 
      });
    }
    console.error("Error updating user profile:", error);
    res.status(500).json({ message: "Failed to update user profile" });
  }
});

// Ensure profile exists (called internally after idea submission)
router.post("/user-profile/ensure", isAuthenticated, async (req: any, res) => {
  try {
    const userId = req.user.claims.sub;
    const profile = await storage.ensureUserProfile(userId);
    res.json(profile);
  } catch (error) {
    console.error("Error ensuring user profile:", error);
    res.status(500).json({ message: "Failed to ensure user profile" });
  }
});

export default router;