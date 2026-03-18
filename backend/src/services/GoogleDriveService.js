import { google } from 'googleapis';
import stream from 'stream';

export class GoogleDriveService {
  constructor() {
    try {
      this.auth = new google.auth.GoogleAuth({
        credentials: {
          client_email: process.env.DRIVE_CLIENT_EMAIL || '',
          private_key: (process.env.DRIVE_PRIVATE_KEY || '').replace(/\\n/g, '\n'),
        },
        scopes: ['https://www.googleapis.com/auth/drive.file'],
      });
      this.drive = google.drive({ version: 'v3', auth: this.auth });
    } catch (error) {
      console.log('Google Drive initialization error (Usually safe if keys are merely absent).');
    }
  }

  async uploadFile(fileBuffer, mimeType, originalName, folderId) {
    if (!process.env.DRIVE_CLIENT_EMAIL || !process.env.DRIVE_PRIVATE_KEY) {
      console.warn('Google Drive credentials missing in .env! Returning a Mock URL for testing.');
      return `https://drive.google.com/mock-file/view?id=${Date.now()}_${originalName.replace(/\s+/g,'_')}`;
    }

    try {
      const bufferStream = new stream.PassThrough();
      bufferStream.end(fileBuffer);

      const requestBody = {
        name: originalName,
        parents: folderId ? [folderId] : [],
      };

      const media = {
        mimeType: mimeType,
        body: bufferStream,
      };

      const response = await this.drive.files.create({
        requestBody,
        media: media,
        fields: 'id, webViewLink, webContentLink',
      });

      // Optionally make it public (Anyone with the link can view)
      await this.drive.permissions.create({
        fileId: response.data.id,
        requestBody: { role: 'reader', type: 'anyone' }
      });

      return response.data.webViewLink;

    } catch (error) {
      console.error("Google Drive Upload Error:", error);
      throw new Error("Failed to upload file to Google Drive");
    }
  }
}
