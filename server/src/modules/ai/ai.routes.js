import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { aiRateLimiter } from '../../middleware/rateLimiters.js';
import { validate } from '../../middleware/validate.js';
import { aiController } from './ai.controller.js';
import { chatSchema, conversationIdSchema, listConversationsSchema } from './ai.schema.js';

const router = Router();
router.use(authenticate, requirePermission('ai:use'));

// aiRateLimiter authenticate ke baad hai, taake limit user ke hisaab se lage
router.post('/chat', aiRateLimiter, validate(chatSchema), aiController.chat);
router.get('/usage', aiController.usage);
router.get('/conversations', validate(listConversationsSchema), aiController.listConversations);
router.get('/conversations/:id/messages', validate(conversationIdSchema), aiController.getMessages);
router.delete('/conversations/:id', validate(conversationIdSchema), aiController.deleteConversation);

export default router;