import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { CommandsModule } from './commands/commands.module';
import { RecordingsModule } from './recordings/recordings.module';
import { S3Module } from './s3/s3.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRoot(process.env.MONGODB_URI!),
    CommandsModule,
    RecordingsModule,
    S3Module,
    UsersModule,
  ],
})
export class AppModule {}
