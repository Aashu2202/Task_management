import prisma from '../config/prisma.js';

export class UserRepository {
  async findById(id) {
    return prisma.user.findUnique({
      where: { User_Id: id },
    });
  }

  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { Work_Email: email },
    });
  }

  async create(data) {
    return prisma.user.create({
      data,
    });
  }

  async update(id, data) {
    return prisma.user.update({
      where: { User_Id: id },
      data,
    });
  }
}
