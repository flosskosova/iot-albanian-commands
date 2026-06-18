import { Injectable, InternalServerErrorException, Logger } from '@nestjs/common';
import { S3Client, PutObjectCommand, DeleteObjectCommand } from '@aws-sdk/client-s3';
import { ConfigService } from '@nestjs/config';

export interface UploadFileDto {
  key: string;
  buffer: Buffer;
  contentType: string;
}

export interface UploadResult {
  url: string;
  key: string;
}

@Injectable()
export class S3Service {
  // Lazy – built on first upload so missing env vars don't crash startup
  private _client: S3Client | null = null;
  private _bucket = '';
  private _region = '';

  private readonly logger = new Logger(S3Service.name);

  constructor(private readonly configService: ConfigService) {}

  private get client(): S3Client {
    if (!this._client) {
      this._region = this.configService.getOrThrow<string>('AWS_REGION');
      this._bucket = this.configService.getOrThrow<string>('AWS_S3_BUCKET');
      this._client = new S3Client({
        region: this._region,
        credentials: {
          accessKeyId: this.configService.getOrThrow<string>('AWS_ACCESS_KEY_ID'),
          secretAccessKey: this.configService.getOrThrow<string>('AWS_SECRET_ACCESS_KEY'),
        },
      });
    }
    return this._client;
  }

  async deleteFile(key: string): Promise<void> {
    try {
      await this.client.send(
        new DeleteObjectCommand({
          Bucket: this._bucket,
          Key: key,
        }),
      );
    } catch (error) {
      this.logger.error(`S3 delete failed for ${key}: ${(error as Error).message}`);
    }
  }

  async uploadFile(dto: UploadFileDto): Promise<UploadResult> {
    try {
      await this.client.send(
        new PutObjectCommand({
          Bucket: this._bucket,
          Key: dto.key,
          Body: dto.buffer,
          ContentType: dto.contentType,
        }),
      );

      const url = `https://${this._bucket}.s3.${this._region}.amazonaws.com/${dto.key}`;
      return { url, key: dto.key };
    } catch (error) {
      throw new InternalServerErrorException(
        `S3 upload failed: ${(error as Error).message}`,
      );
    }
  }
}
