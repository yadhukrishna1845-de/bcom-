import { Router } from "express";
import { createChatController } from "../controllers/chatController.js";

export function createChatRouter({ rateLimiter, validator, santaService, studentService = null }) {
  const router = Router();
  const handler = createChatController(santaService, studentService);
  router.post("/chat", rateLimiter, validator, handler);
  router.post("/santa-ai", rateLimiter, validator, handler);
  router.post("/labs/chat", rateLimiter, validator, handler);
  return router;
}
