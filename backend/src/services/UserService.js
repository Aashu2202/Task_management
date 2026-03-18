import prisma from '../config/prisma.js';

export class UserService {
  async getAllUsers() {
    return prisma.user.findMany({
      select: {
        User_Id: true,
        First_Name: true,
        Last_Name: true,
        Work_Email: true,
        Profile_Photo_URL: true
      }
    });
  }

  async getProfile(userId) {
    return prisma.user.findUnique({
      where: { User_Id: userId }
    });
  }

  async updateProfile(userId, data) {
    return prisma.user.update({
      where: { User_Id: userId },
      data
    });
  }
}
