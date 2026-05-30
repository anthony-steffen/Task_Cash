import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { ApproveTaskDto } from './dto/approve-task.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { RejectTaskDto } from './dto/reject-task.dto';
import { SubmitTaskDto } from './dto/submit-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { TasksService } from './tasks.service';

@ApiTags('tasks')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('tasks')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.tasks.list(user);
  }

  @Roles(UserRole.ADMIN)
  @Post()
  create(@CurrentUser() user: RequestUser, @Body() dto: CreateTaskDto) {
    return this.tasks.create(user, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch(':id')
  update(@CurrentUser() user: RequestUser, @Param('id') taskId: string, @Body() dto: UpdateTaskDto) {
    return this.tasks.update(user, taskId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Delete(':id')
  softDelete(@CurrentUser() user: RequestUser, @Param('id') taskId: string) {
    return this.tasks.softDelete(user, taskId);
  }

  @Roles(UserRole.CHILD)
  @Post('assignments/:assignmentId/submit')
  submit(
    @CurrentUser() user: RequestUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: SubmitTaskDto,
  ) {
    return this.tasks.submitAssignment(user, assignmentId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Get('approvals/pending')
  pendingApprovals(@CurrentUser() user: RequestUser) {
    return this.tasks.pendingApprovals(user);
  }

  @Roles(UserRole.ADMIN)
  @Post('approvals/:assignmentId/approve')
  approve(
    @CurrentUser() user: RequestUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: ApproveTaskDto,
  ) {
    return this.tasks.approveAssignment(user, assignmentId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post('approvals/:assignmentId/reject')
  reject(
    @CurrentUser() user: RequestUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: RejectTaskDto,
  ) {
    return this.tasks.rejectAssignment(user, assignmentId, dto);
  }
}
