import { TaskController } from '../controllers/TaskController.js';

export default async function taskRoutes(fastify) {
  const taskController = new TaskController();

  fastify.get('/', { preHandler: [fastify.authenticate] }, taskController.getTasks.bind(taskController));
  fastify.post('/', { preHandler: [fastify.authenticate] }, taskController.createTask.bind(taskController));
  fastify.put('/:id', { preHandler: [fastify.authenticate] }, taskController.updateTask.bind(taskController));
  fastify.delete('/:id', { preHandler: [fastify.authenticate] }, taskController.deleteTask.bind(taskController));
  fastify.get('/stats', { preHandler: [fastify.authenticate] }, taskController.getDashboardStats.bind(taskController));
  
  // Timer routes
  fastify.post('/:id/start', { preHandler: [fastify.authenticate] }, taskController.startTimer.bind(taskController));
  fastify.post('/:id/stop', { preHandler: [fastify.authenticate] }, taskController.stopTimer.bind(taskController));
}
