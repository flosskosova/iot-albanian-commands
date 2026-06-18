import { Injectable, UnauthorizedException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from './user.schema';
import { RecordingsService } from '../recordings/recordings.service';

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    private readonly recordingsService: RecordingsService,
  ) {}

  async register(dto: {
    name: string;
    lastName: string;
    gender: string;
    password: string;
  }): Promise<UserDocument> {
    const existing = await this.userModel.findOne({
      name: dto.name.trim(),
      lastName: dto.lastName.trim(),
    });

    if (existing) {
      await this.recordingsService.deleteByUser(existing._id.toString());
      await this.userModel.findByIdAndDelete(existing._id);
    }

    const hashed = await bcrypt.hash(dto.password, 10);

    const user = await this.userModel.create({
      name: dto.name.trim(),
      lastName: dto.lastName.trim(),
      gender: dto.gender,
      password: hashed,
    });

    return user;
  }

  async login(name: string, lastName: string, password: string): Promise<UserDocument> {
    const user = await this.userModel.findOne({
      name: name.trim(),
      lastName: lastName.trim(),
    });
    if (!user) throw new UnauthorizedException('Emri ose fjalëkalimi është gabim');

    const match = await bcrypt.compare(password, user.password);
    if (!match) throw new UnauthorizedException('Emri ose fjalëkalimi është gabim');

    return user;
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id);
  }
}
