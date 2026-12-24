import { formatError } from "../utils/responseFormatter.js";

function extractBearer(req) {
  const auth = req.headers.authorization || "";
  if (!auth.startsWith("Bearer ")) return null;
  return auth.slice(7).trim() || null;
}

export function createAuthMiddleware(authService) {
  return {
    requireAuth(req, res, next) {
      const token = extractBearer(req);
      const payload = authService.verifyToken(token);
      if (!payload) {
        return res.status(401).json(formatError("UNAUTHORIZED", "Authentication required. Please log in."));
      }
      const user = authService.getUserById(payload.sub);
      if (!user) {
        return res.status(401).json(formatError("UNAUTHORIZED", "User session is no longer valid."));
      }
      req.user = user;
      return next();
    },

    optionalAuth(req, _res, next) {
      const token = extractBearer(req);
      const payload = authService.verifyToken(token);
      if (payload) {
        const user = authService.getUserById(payload.sub);
        if (user) req.user = user;
      }
      return next();
    }
  };
}
