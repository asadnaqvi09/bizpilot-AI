// /users: standard CRUD routes (permission 'user:*'). DELETE = deactivate.

import { createCrudRouter } from '../common/crudRoutes.js';
import { userController } from './user.controller.js';
import { userSchema } from './user.schema.js';

export default createCrudRouter({ controller: userController, schema: userSchema, permission: 'user' });
