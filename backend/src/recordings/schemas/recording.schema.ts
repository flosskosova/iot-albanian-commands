import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RecordingDocument = Recording & Document;

@Schema({ timestamps: true })
export class Recording {
  @Prop({ required: true, type: Types.ObjectId, ref: 'User', index: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  username: string;

  @Prop({ required: true })
  sentenceId: number;

  @Prop({ required: true })
  sentence: string;

  @Prop({ required: true })
  category: string;

  @Prop({ required: true })
  s3Url: string;

  @Prop({ required: true })
  s3Key: string;
}

export const RecordingSchema = SchemaFactory.createForClass(Recording);
