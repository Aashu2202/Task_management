import { TaskRepository } from '../repositories/TaskRepository.js';

export class TaskService {
  constructor() {
    this.taskRepository = new TaskRepository();
  }

  async getUserTasks(userId) {
    return this.taskRepository.findAllByUser(userId);
  }

  async createTask(userId, data) {
    const { memberIds, ...taskData } = data;
    return this.taskRepository.create({ ...taskData, User_Id: userId }, memberIds || []);
  }

  async updateTask(taskId, userId, data) {
    const { memberIds, ...taskData } = data;
    return this.taskRepository.update(taskId, userId, taskData, memberIds);
  }

  async deleteTask(taskId, userId) {
    return this.taskRepository.delete(taskId, userId);
  }

  async startTimer(taskId, userId) {
    // 1. Check if any other task is running for this user
    const runningLog = await this.taskRepository.findRunningLog(userId);
    if (runningLog) {
      // Auto-stop the previous running log
      await this.stopTimer(runningLog.Task_Id, userId);
    }

    // 2. Start new log
    await this.taskRepository.startLog(taskId, userId);
    await this.taskRepository.setTaskRunning(taskId, true);
    
    return this.taskRepository.findById(taskId);
  }

  async stopTimer(taskId, userId) {
    const runningLog = await this.taskRepository.findRunningLog(userId);
    if (!runningLog || runningLog.Task_Id !== taskId) {
      throw new Error('No running timer for this task');
    }

    const duration = Math.floor((new Date() - new Date(runningLog.Start_Time)) / 1000); // duration in seconds
    
    await this.taskRepository.stopLog(runningLog.Id, duration);
    await this.taskRepository.incrementTotalTime(taskId, duration);

    return this.taskRepository.findById(taskId);
  }

  async getDashboardStats(userId) {
    const tasks = await this.taskRepository.findAllByUser(userId);
    
    const stats = {
      total: tasks.length,
      pending: tasks.filter(t => t.Status === 'Pending').length,
      inProgress: tasks.filter(t => t.Status === 'In Progress').length,
      completed: tasks.filter(t => t.Status === 'Completed').length,
      hold: tasks.filter(t => t.Status === 'Hold').length,
    };

    const statusDistribution = [
      { name: 'Pending', value: stats.pending },
      { name: 'In Progress', value: stats.inProgress },
      { name: 'Completed', value: stats.completed },
      { name: 'Hold', value: stats.hold },
    ];

    const tasksOverTime = tasks.reduce((acc, task) => {
      const date = task.Created_at.toISOString().split('T')[0];
      acc[date] = (acc[date] || 0) + 1;
      return acc;
    }, {});

    const barData = Object.entries(tasksOverTime).map(([date, count]) => ({
      date, count
    })).sort((a, b) => a.date.localeCompare(b.date)).slice(-7);

    return { stats, statusDistribution, barData };
  }
}
