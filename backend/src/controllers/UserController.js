import { UserService } from '../services/UserService.js';

export class UserController {
  constructor() {
    this.userService = new UserService();
  }

  async getAllUsers(request, reply) {
    const users = await this.userService.getAllUsers();
    return reply.send(users);
  }

  async getUserProfile(request, reply) {
    const userId = request.user.userId;
    const user = await this.userService.getProfile(userId);
    if (!user) return reply.status(404).send({ error: 'User not found' });
    const { Password, ...userProfile } = user;
    return reply.send(userProfile);
  }

  async updateUserProfile(request, reply) {
    const userId = request.user.userId;
    const updateData = request.body;
    try {
      const user = await this.userService.updateProfile(userId, updateData);
      const { Password, ...userProfile } = user;
      return reply.send(userProfile);
    } catch (err) {
      return reply.status(400).send({ error: 'Update failed' });
    }
  }
}
