import { Controller, Post, Get, Body, Param, HttpCode, HttpStatus } from '@nestjs/common';
import { UsersService } from './users.service';

@Controller('auth')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Post('register')
  async register(
    @Body('name') name: string,
    @Body('lastName') lastName: string,
    @Body('gender') gender: string,
    @Body('password') password: string,
  ) {
    const user = await this.usersService.register({ name, lastName, gender, password });

    return {
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        lastName: user.lastName,
        gender: user.gender,
      },
    };
  }

  @HttpCode(HttpStatus.OK)
  @Post('login')
  async login(
    @Body('name') name: string,
    @Body('lastName') lastName: string,
    @Body('password') password: string,
  ) {
    const user = await this.usersService.login(name, lastName, password);

    return {
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        lastName: user.lastName,
        gender: user.gender,
      },
    };
  }

  @Get('me/:id')
  async me(@Param('id') id: string) {
    const user = await this.usersService.findById(id);
    if (!user) return { success: false, message: 'User not found' };

    return {
      success: true,
      data: {
        _id: user._id,
        name: user.name,
        lastName: user.lastName,
        gender: user.gender,
      },
    };
  }
}
