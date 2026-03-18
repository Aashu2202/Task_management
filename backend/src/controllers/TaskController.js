import { TaskService } from '../services/TaskService.js';

export class TaskController {
  constructor() {
    this.taskService = new TaskService();
  }

  async getTasks(request, reply) {
    const userId = request.user.userId;
    const tasks = await this.taskService.getUserTasks(userId);
    return reply.send(tasks);
  }

  async createTask(request, reply) {
    const userId = request.user.userId;
    const taskData = request.body;
    const task = await this.taskService.createTask(userId, taskData);
    return reply.status(201).send(task);
  }

  async updateTask(request, reply) {
    const userId = request.user.userId;
    const { id } = request.params;
    const taskData = request.body;
    try {
      const task = await this.taskService.updateTask(id, userId, taskData);
      return reply.send(task);
    } catch (err) {
      console.error(err);
      return reply.status(403).send({ error: 'Update failed or permission denied' });
    }
  }

  async deleteTask(request, reply) {
    const userId = request.user.userId;
    const { id } = request.params;
    try {
      await this.taskService.deleteTask(id, userId);
      return reply.send({ message: 'Task deleted successfully' });
    } catch (err) {
      return reply.status(403).send({ error: 'Permission denied' });
    }
  }

  async startTimer(request, reply) {
    const userId = request.user.userId;
    const { id } = request.params;
    try {
      const task = await this.taskService.startTimer(id, userId);
      return reply.send(task);
    } catch (err) {
      return reply.status(400).send({ error: err.message });
    }
  }

  async stopTimer(request, reply) {
    const userId = request.user.userId;
    const { id } = request.params;
    try {
      const task = await this.taskService.stopTimer(id, userId);
      return reply.send(task);
    } catch (err) {
      return reply.status(400).send({ error: err.message });
    }
  }

  async getDashboardStats(request, reply) {
    const userId = request.user.userId;
    const dashboardData = await this.taskService.getDashboardStats(userId);
    return reply.send(dashboardData);
  }
}
