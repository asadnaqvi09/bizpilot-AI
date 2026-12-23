import { recordAudit } from "../audit/audit.service.js";
import { userService } from "./user.service.js";

const audit = (req, action, entityId, metadata) =>
  recordAudit({
    orgId: req.auth.orgId,
    userId: req.auth.userId,
    action: `user.${action}`,
    entity: "User",
    entityId,
    metadata,
  });

export const userController = {
  list: async (req, res) =>
    res.json(await userService.list(req.auth.orgId, req.validated.query)),
  get: async (req, res) =>
    res.json({
      data: await userService.get(req.auth.orgId, req.validated.params.id),
    }),
  create: async (req, res) => {
    const data = await userService.create(
      req.auth.orgId,
      req.validated.body,
      req.auth.role,
    );
    await audit(req, "create", data._id, { role: data.role });
    res.status(201).json({ data });
  },
  update: async (req, res) => {
    const body = req.validated.body;
    const data = await userService.update(
      req.auth.orgId,
      req.validated.params.id,
      body,
      req.auth.role,
    );
    // 'password' ka sirf naam fields mein aata hai, value kabhi nahi.
    await audit(req, "update", data._id, {
      fields: Object.keys(body),
      ...(body.role ? { role: body.role } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
    });
    res.json({ data });
  },
  remove: async (req, res) => {
    await userService.remove(
      req.auth.orgId,
      req.validated.params.id,
      req.auth.userId,
      req.auth.role,
    );
    await audit(req, "deactivate", req.validated.params.id);
    res.status(204).end();
  },
};
