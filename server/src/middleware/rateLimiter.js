import rateLimit from "express-rate-limit";
import { formatError } from "../utils/responseFormatter.js";

export function createChatRateLimiter(envConfig) {
  return rateLimit({
    windowMs: envConfig.rateLimitWindowMs || 60000,
    max: envConfig.rateLimitMax || 15,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_req, res) => {
      res
        .status(429)
        .json(
          formatError(
            "RATE_LIMITED",
            "You have reached the SANTA AI usage limit. Please wait before sending another message."
          )
        );
    }
  });
}
