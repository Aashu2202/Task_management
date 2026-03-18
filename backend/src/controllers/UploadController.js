import { GoogleDriveService } from '../services/GoogleDriveService.js';

export class UploadController {
  constructor() {
    this.driveService = new GoogleDriveService();
  }

  async uploadFile(request, reply) {
    try {
      console.log('Incoming Upload Request...');
      console.log('Headers:', request.headers['content-type']);
      
      if (!request.isMultipart()) {
        console.log('Not a multipart request');
        return reply.status(400).send({ error: 'Request is not multipart' });
      }

      let fileData = null;
      const parts = request.parts();
      for await (const part of parts) {
        console.log('Processing part:', part.fieldname, part.type);
        if (part.type === 'file') {
          fileData = part;
          break;
        }
      }

      console.log('File Part Data:', fileData ? { fieldname: fileData.fieldname, filename: fileData.filename, mimetype: fileData.mimetype } : 'NULL');
      
      if (!fileData) return reply.status(400).send({ error: 'No file uploaded' });

      // Load file entirely into memory
      const buffer = await fileData.toBuffer(); 

      const fileUrl = await this.driveService.uploadFile(
        buffer, 
        fileData.mimetype, 
        fileData.filename,
        process.env.DRIVE_FOLDER_ID
      );
      
      return reply.send({ url: fileUrl, filename: data.filename });
    } catch (error) {
       console.error('File Upload Error:', error);
       return reply.status(500).send({ error: 'File Upload Failed' });
    }
  }
}
