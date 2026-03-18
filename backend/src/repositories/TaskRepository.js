import prisma from '../config/prisma.js';

export class TaskRepository {
  async findAllByUser(userId) {
    return prisma.task.findMany({
      where: {
        OR: [
          { User_Id: userId },
          { members: { some: { User_Id: userId } } }
        ]
      },
      include: {
        members: { include: { user: true } },
        timeLogs: true
      },
      orderBy: { Created_at: 'desc' },
    });
  }

  async findById(taskId) {
    return prisma.task.findUnique({
      where: { Task_Id: taskId },
      include: { members: { include: { user: true } }, timeLogs: true }
    });
  }

  async create(data, memberIds = []) {
    return prisma.task.create({
      data: {
        ...data,
        members: {
          create: memberIds.map(id => ({ User_Id: id }))
        }
      },
      include: { members: true }
    });
  }

  async update(taskId, userId, data, memberIds) {
    const updateData = { ...data };
    
    // If memberIds provided, sync them
    if (memberIds) {
      await prisma.taskMember.deleteMany({ where: { Task_Id: taskId } });
      updateData.members = {
        create: memberIds.map(id => ({ User_Id: id }))
      };
    }

    return prisma.task.update({
      where: { Task_Id: taskId }, // Assuming any member can update or only owner? User_Id: userId removed for now as any member might update status
      data: updateData,
      include: { members: true }
    });
  }

  async delete(taskId, userId) {
    return prisma.task.delete({
      where: { Task_Id: taskId, User_Id: userId },
    });
  }

  // Timer Related
  async findRunningLog(userId) {
    return prisma.timeLog.findFirst({
      where: { User_Id: userId, End_Time: null },
      include: { task: true }
    });
  }

  async startLog(taskId, userId) {
    return prisma.timeLog.create({
      data: { Task_Id: taskId, User_Id: userId, Start_Time: new Date() }
    });
  }

  async stopLog(logId, duration) {
    return prisma.timeLog.update({
      where: { Id: logId },
      data: { End_Time: new Date(), Duration: duration }
    });
  }

  async incrementTotalTime(taskId, duration) {
    return prisma.task.update({
      where: { Task_Id: taskId },
      data: { 
        Total_Time: { increment: duration },
        Is_Running: false // When stopping a log, we set Is_Running to false unless we have a complex multi-user logic. 
        // For now, if anyone stops it, it's not running.
      }
    });
  }

  async setTaskRunning(taskId, isRunning) {
    return prisma.task.update({
      where: { Task_Id: taskId },
      data: { Is_Running: isRunning }
    });
  }
}
