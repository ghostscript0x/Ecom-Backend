import { Injectable, Inject } from '@nestjs/common';
import appConfig from '../config/app.config';
import type { ConfigType } from '@nestjs/config';

@Injectable()
export class UploadsService {
  constructor(
    @Inject(appConfig.KEY)
    private config: ConfigType<typeof appConfig>,
  ) {}

  getFileUrl(filename: string): string {
    return `${process.env.BASE_URL || 'http://localhost:3000'}/uploads/${filename}`;
  }

  getMultipleFileUrls(files: Express.Multer.File[]): string[] {
    return files.map((file) => this.getFileUrl(file.filename));
  }
}
