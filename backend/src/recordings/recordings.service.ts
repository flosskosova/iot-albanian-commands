import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { S3Service } from '../s3/s3.service';
import { Recording, RecordingDocument } from './schemas/recording.schema';

export interface SaveRecordingDto {
  userId: string;
  username: string;
  sentenceId: number;
  sentence: string;
  category: string;
  microphone: string;
  audioBuffer: Buffer;
}

export interface SavedRecording {
  _id: string;
  userId: string;
  username: string;
  sentenceId: number;
  sentence: string;
  category: string;
  fileName: string;
  savedAt: string;
  s3Url?: string;
}

@Injectable()
export class RecordingsService {
  private readonly logger = new Logger(RecordingsService.name);

  constructor(
    @InjectModel(Recording.name) private recordingModel: Model<RecordingDocument>,
    private readonly s3Service: S3Service,
  ) {}

  async saveRecording(dto: SaveRecordingDto): Promise<SavedRecording> {
    const safeSentence = dto.sentence.replace(/[/\\?%*:|"<>]/g, '-').trim();
    const safeUsername = dto.username.replace(/[/\\?%*:|"<>]/g, '-').trim();
    const fileName = `${safeSentence} - ${safeUsername}.wav`;

    let s3Url: string | undefined;
    let s3Key: string | undefined;

    try {
      s3Key = `recordings/${dto.username}/${fileName}`;
      const uploadResult = await this.s3Service.uploadFile({
        key: s3Key,
        buffer: dto.audioBuffer,
        contentType: 'audio/wav',
      });
      s3Url = uploadResult.url;
      this.logger.log(`Uploaded to S3: ${s3Url}`);
    } catch (e) {
      this.logger.error(`Failed to upload to S3: ${(e as Error).message}`);
      throw e;
    }

    const recording = await this.recordingModel.create({
      userId: new Types.ObjectId(dto.userId),
      username: dto.username,
      sentenceId: dto.sentenceId,
      sentence: dto.sentence,
      category: dto.category,
      s3Url,
      s3Key,
    });

    const doc = recording.toObject();

    return {
      _id: doc._id.toString(),
      userId: dto.userId,
      username: dto.username,
      sentenceId: dto.sentenceId,
      sentence: dto.sentence,
      category: dto.category,
      fileName,
      savedAt: (doc as any).createdAt?.toISOString?.() || new Date().toISOString(),
      s3Url,
    };
  }

  async findByUser(userId: string): Promise<SavedRecording[]> {
    const recordings = await this.recordingModel
      .find({ userId: new Types.ObjectId(userId) })
      .sort({ sentenceId: 1 })
      .lean();

    return recordings.map((r) => ({
      _id: (r._id as Types.ObjectId).toString(),
      userId: (r.userId as Types.ObjectId).toString(),
      username: r.username,
      sentenceId: r.sentenceId,
      sentence: r.sentence,
      category: r.category,
      fileName: r.s3Key?.split('/').pop() || '',
      savedAt: (r as any).createdAt?.toISOString?.() || '',
      s3Url: r.s3Url,
    }));
  }

  async deleteByUser(userId: string): Promise<void> {
    const recordings = await this.recordingModel.find({ userId: new Types.ObjectId(userId) }).lean();

    for (const r of recordings) {
      if (r.s3Key) {
        try {
          await this.s3Service.deleteFile(r.s3Key);
        } catch {
          // continue even if S3 delete fails
        }
      }
    }

    await this.recordingModel.deleteMany({ userId: new Types.ObjectId(userId) });
    this.logger.log(`Deleted ${recordings.length} recordings for user ${userId}`);
  }

  async findOne(id: string): Promise<SavedRecording | null> {
    const r = await this.recordingModel.findById(id).lean();
    if (!r) return null;

    return {
      _id: (r._id as Types.ObjectId).toString(),
      userId: (r.userId as Types.ObjectId).toString(),
      username: r.username,
      sentenceId: r.sentenceId,
      sentence: r.sentence,
      category: r.category,
      fileName: r.s3Key?.split('/').pop() || '',
      savedAt: (r as any).createdAt?.toISOString?.() || '',
      s3Url: r.s3Url,
    };
  }
}
