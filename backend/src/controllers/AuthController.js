import { AuthService } from '../services/AuthService.js';
import { UserRepository } from '../repositories/UserRepository.js';

export class AuthController {
  constructor() {
    this.authService = new AuthService();
    this.userRepository = new UserRepository();
  }

  async login(request, reply) {
    const { email, password } = request.body;
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      return reply.status(401).send({ error: 'Invalid credentials' });
    }
    const token = request.server.jwt.sign({ userId: user.User_Id, role: user.Role });
    return reply.send({ token, user });
  }

  async register(request, reply) {
    const { email, password, firstName, lastName, role } = request.body;
    const existingUser = await this.userRepository.findByEmail(email);
    if (existingUser) {
      return reply.status(400).send({ error: 'User already exists' });
    }
    const hashedPassword = await this.authService.hashPassword(password);
    const user = await this.userRepository.create({
      Work_Email: email,
      Password: hashedPassword,
      First_Name: firstName,
      Last_Name: lastName,
      Role: role || 'User',
      Theme: 'light',
    });
    return reply.status(201).send({ message: 'User created', userId: user.User_Id });
  }
}
