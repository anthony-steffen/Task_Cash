import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CloseMonthDto } from './dto/close-month.dto';
import { MarkPaidDto } from './dto/mark-paid.dto';
import { ReopenStatementDto } from './dto/reopen-statement.dto';
import { StatementsService } from './statements.service';

@ApiTags('statements')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('statements')
export class StatementsController {
  constructor(private readonly statements: StatementsService) {}

  @Get()
  list(@CurrentUser() user: RequestUser) {
    return this.statements.list(user);
  }

  @Roles(UserRole.ADMIN)
  @Post(':childId/close')
  closeMonth(
    @CurrentUser() user: RequestUser,
    @Param('childId') childId: string,
    @Body() dto: CloseMonthDto,
  ) {
    return this.statements.closeMonth(user, childId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post(':statementId/reopen')
  reopen(
    @CurrentUser() user: RequestUser,
    @Param('statementId') statementId: string,
    @Body() dto: ReopenStatementDto,
  ) {
    return this.statements.reopen(user, statementId, dto);
  }

  @Roles(UserRole.ADMIN)
  @Post(':statementId/mark-paid')
  markPaid(
    @CurrentUser() user: RequestUser,
    @Param('statementId') statementId: string,
    @Body() dto: MarkPaidDto,
  ) {
    return this.statements.markPaid(user, statementId, dto);
  }
}
