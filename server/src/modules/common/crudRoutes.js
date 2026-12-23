// Generic router: 5 standard routes + authenticate + permission. createCrudRouter({ controller, schema, permission }).

import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requirePermission } from '../../middleware/authorize.js';
import { validate } from '../../middleware/validate.js';

export function createCrudRouter({ controller, schema, permission }) {
  const router = Router();
  const read = requirePermission(`${permission}:read`);
  const write = requirePermission(`${permission}:write`);
  router.use(authenticate);
  router.get('/', read, validate(schema.list), controller.list);
  router.post('/', write, validate(schema.create), controller.create);
  router.get('/:id', read, validate(schema.byId), controller.get);
  router.patch('/:id', write, validate(schema.update), controller.update);
  router.delete('/:id', write, validate(schema.byId), controller.remove);
  return router;
}
