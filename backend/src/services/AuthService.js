import bcrypt from 'bcrypt';
import { UserRepository } from '../repositories/UserRepository.js';

export class AuthService {
  constructor() {
    this.userRepository = new UserRepository();
  }

  async validateUser(email, password) {
    const user = await this.userRepository.findByEmail(email);
    if (user && await bcrypt.compare(password, user.Password)) {
      const { Password, ...userWithoutPassword } = user;
      return userWithoutPassword;
    }
    return null;
  }

  async hashPassword(password) {
    return bcrypt.hash(password, 10);
  }
}
