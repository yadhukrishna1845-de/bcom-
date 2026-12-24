import { formatSuccess } from "../utils/responseFormatter.js";

export function createChatController(santaService, studentService = null) {
  return async (req, res, next) => {
    try {
      const { message, history, context, sessionId } = req.validatedChat;
      const result = await santaService.askSanta({
        message,
        history,
        context,
        sessionId,
        userId: req.user?.id || null,
        studentService
      });

      if (studentService) {
        try {
          const userId = req.user?.id || null;
          studentService.logChatMessage({
            userId,
            sessionId: result.sessionId,
            role: "user",
            text: message,
            pageContext: context?.page || "/"
          });
          studentService.logChatMessage({
            userId,
            sessionId: result.sessionId,
            role: "assistant",
            text: result.reply,
            pageContext: context?.page || "/"
          });
        } catch {
          // Non-blocking audit persistence
        }
      }

      const remHeader = res.getHeader("RateLimit-Remaining");
      const remainingRequests = remHeader !== undefined ? Number(remHeader) : null;

      return res.status(200).json(
        formatSuccess({
          reply: result.reply,
          sessionId: result.sessionId,
          remainingRequests,
          metadata: result.metadata || null
        })
      );
    } catch (err) {
      next(err);
    }
  };
}
