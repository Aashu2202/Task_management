import Fastify from 'fastify';
import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import env from '@fastify/env';
import authRoutes from './routes/AuthRoutes.js';
import taskRoutes from './routes/TaskRoutes.js';
import userRoutes from './routes/UserRoutes.js';
import uploadRoutes from './routes/UploadRoutes.js';
import multipart from '@fastify/multipart';

const fastify = Fastify({
  logger: true,
});

const schema = {
  type: 'object',
  required: ['DATABASE_URL', 'JWT_SECRET'],
  properties: {
    PORT: { type: 'string', default: '5000' },
    DATABASE_URL: { type: 'string' },
    JWT_SECRET: { type: 'string' },
  },
};

const start = async () => {
  try {
    await fastify.register(env, {
      confKey: 'config',
      schema: schema,
      dotenv: true,
      data: process.env,
    });

    await fastify.register(cors, { 
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS']
    });

    await fastify.register(multipart, {
      limits: { fileSize: 50 * 1024 * 1024 } // 50MB file size limit
    });

    await fastify.register(jwt, {
      secret: fastify.config.JWT_SECRET,
    });

    // Authentication decorator
    fastify.decorate("authenticate", async (request, reply) => {
      try {
        await request.jwtVerify();
      } catch (err) {
        reply.send(err);
      }
    });

    // Register routes
    fastify.register(authRoutes, { prefix: '/api/auth' });
    fastify.register(taskRoutes, { prefix: '/api/tasks' });
    fastify.register(userRoutes, { prefix: '/api/users' });
    fastify.register(uploadRoutes, { prefix: '/api/upload' });

    fastify.get('/ping', async () => {
      return { status: 'healthy', version: '1.0.0' };
    });

    const port = parseInt(fastify.config.PORT || '5000');
    await fastify.listen({ port, host: '0.0.0.0' });
    console.log(`Server listening on http://localhost:${port}`);
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};

start();
