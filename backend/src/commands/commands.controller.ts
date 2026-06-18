import { Controller, Get } from '@nestjs/common';
import { CommandsService } from './commands.service';

@Controller('commands')
export class CommandsController {
  constructor(private readonly commandsService: CommandsService) {}

  @Get()
  getAll() {
    return {
      success: true,
      count: this.commandsService.getAll().length,
      data: this.commandsService.getAll(),
    };
  }
}
