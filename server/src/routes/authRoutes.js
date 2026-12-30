import { Router } from "express";
import { z } from "zod";
import { formatError } from "../utils/responseFormatter.js";

const registerSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters.").max(50),
  email: z.string().trim().email("Please enter a valid email address."),
  password: z.string().min(6, "Password must be at least 6 characters.").max(100),
  primaryTrack: z.string().trim().max(60).optional()
});

const loginSchema = z.object({
  email: z.string().trim().min(2, "Please enter a valid email or username.").max(120),
  password: z.string().min(1, "Password is required.")
});

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(50).optional(),
  primaryTrack: z.string().trim().max(60).optional(),
  preferences: z
    .object({
      theme: z.enum(["light", "dark"]).optional(),
      selectedDateRange: z.enum(["7d", "30d", "90d", "all"]).optional(),
      selectedCategory: z.string().max(60).optional(),
      showWelcomeMessage: z.boolean().optional()
    })
    .optional()
});

export function createAuthRouter({ authService, authMiddleware }) {
  const router = Router();

  router.post("/auth/register", (req, res, next) => {
    try {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid registration details."));
      }
      const { user, token } = authService.register(parsed.data);
      return res.status(201).json({ success: true, user, token });
    } catch (err) {
      return next(err);
    }
  });

  router.post("/auth/login", (req, res, next) => {
    try {
      const parsed = loginSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid login credentials."));
      }
      const { user, token } = authService.login(parsed.data);
      return res.status(200).json({ success: true, user, token });
    } catch (err) {
      return next(err);
    }
  });

  router.get("/auth/me", authMiddleware.requireAuth, (req, res) => {
    return res.status(200).json({ success: true, user: req.user });
  });

  router.patch("/auth/profile", authMiddleware.requireAuth, (req, res, next) => {
    try {
      const parsed = updateProfileSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json(formatError("VALIDATION_ERROR", parsed.error.issues[0]?.message || "Invalid profile update."));
      }
      const user = authService.updateProfile(req.user.id, parsed.data);
      return res.status(200).json({ success: true, user });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
