import { UserController } from '../controllers/UserController.js';

export default async function userRoutes(fastify) {
  const userController = new UserController();

  fastify.get('/profile', { preHandler: [fastify.authenticate] }, userController.getUserProfile.bind(userController));
  fastify.put('/profile', { preHandler: [fastify.authenticate] }, userController.updateUserProfile.bind(userController));
  fastify.get('/', { preHandler: [fastify.authenticate] }, userController.getAllUsers.bind(userController));
}
