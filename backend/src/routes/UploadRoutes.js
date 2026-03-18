import { UploadController } from '../controllers/UploadController.js';

export default async function uploadRoutes(fastify, options) {
  const uploadController = new UploadController();
  
  fastify.post('/', { preValidation: [fastify.authenticate] }, uploadController.uploadFile.bind(uploadController));
}
