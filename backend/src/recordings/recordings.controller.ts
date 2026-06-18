import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { memoryStorage } from 'multer';
import { RecordingsService } from './recordings.service';

@Controller('recordings')
export class RecordingsController {
  constructor(private readonly recordingsService: RecordingsService) {}

  @Post('upload')
  @UseInterceptors(
    FileInterceptor('audio', {
      storage: memoryStorage(),
      fileFilter: (req, file, cb) => {
        const isWavExt = file.originalname.toLowerCase().endsWith('.wav');
        const isWavMime = file.mimetype.includes('wav');
        if (!isWavExt && !isWavMime) {
          return cb(new BadRequestException('Only .wav files are allowed!'), false);
        }
        cb(null, true);
      },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @Body('userId')     userId:     string,
    @Body('username')   username:   string,
    @Body('sentenceId') sentenceId: string,
    @Body('sentence')   sentence:   string,
    @Body('category')   category:   string,
    @Body('microphone') microphone: string,
  ) {
    if (!file)             throw new BadRequestException('Audio file is required');
    if (!userId?.trim())   throw new BadRequestException('userId is required');
    if (!username?.trim()) throw new BadRequestException('username is required');
    if (!sentenceId)       throw new BadRequestException('sentenceId is required');
    if (!sentence?.trim()) throw new BadRequestException('sentence is required');

    const result = await this.recordingsService.saveRecording({
      userId: userId.trim(),
      username: username.trim(),
      sentenceId: parseInt(sentenceId, 10),
      sentence: sentence.trim(),
      category: category?.trim() || 'general',
      microphone: microphone?.trim() || 'Unknown',
      audioBuffer: file.buffer,
    });

    return { success: true, data: result };
  }

  @Get()
  async findByUser(@Query('userId') userId: string) {
    if (!userId?.trim()) throw new BadRequestException('userId query param is required');
    const recordings = await this.recordingsService.findByUser(userId.trim());
    return { success: true, count: recordings.length, data: recordings };
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const recording = await this.recordingsService.findOne(id);
    if (!recording) return { success: false, message: 'Recording not found' };
    return { success: true, data: recording };
  }
}
