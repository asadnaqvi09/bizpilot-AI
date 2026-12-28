// AI ka HTTP layer: validated data service ko dena, jawab wapas bhejna.

import * as aiService from './ai.service.js';

export const aiController = {
  chat: async (req, res) =>
    res.json({ data: await aiService.chatWithAssistant({ auth: req.auth, ...req.validated.body }) }),
  listConversations: async (req, res) =>
    res.json(await aiService.listConversations(req.auth, req.validated.query)),
  getMessages: async (req, res) =>
    res.json(await aiService.getConversationMessages(req.auth, req.validated.params.id)),
  deleteConversation: async (req, res) =>
    res.json({ data: await aiService.deleteConversation(req.auth, req.validated.params.id) }),
  usage: async (req, res) => res.json({ data: await aiService.getUsage(req.auth) }),
};