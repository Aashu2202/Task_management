import { AuthController } from '../controllers/AuthController.js';

export default async function authRoutes(fastify) {
  const authController = new AuthController();

  fastify.post('/login', authController.login.bind(authController));
  fastify.post('/register', authController.register.bind(authController));
}
