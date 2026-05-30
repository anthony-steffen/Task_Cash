import { Body, Controller, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { CurrentUser, RequestUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CreateChildDto } from './dto/create-child.dto';
import { UpdateChildDto } from './dto/update-child.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';
import { FamiliesService } from './families.service';

@ApiTags('families')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('families')
export class FamiliesController {
  constructor(private readonly families: FamiliesService) {}

  @Get('current')
  current(@CurrentUser() user: RequestUser) {
    return this.families.current(user);
  }

  @Roles(UserRole.ADMIN)
  @Patch('current')
  updateCurrent(@CurrentUser() user: RequestUser, @Body() dto: UpdateFamilyDto) {
    return this.families.updateCurrent(user, dto);
  }

  @Get('children')
  listChildren(@CurrentUser() user: RequestUser) {
    return this.families.listChildren(user);
  }

  @Roles(UserRole.ADMIN)
  @Post('children')
  createChild(@CurrentUser() user: RequestUser, @Body() dto: CreateChildDto) {
    return this.families.createChild(user, dto);
  }

  @Roles(UserRole.ADMIN)
  @Patch('children/:id')
  updateChild(
    @CurrentUser() user: RequestUser,
    @Param('id') childId: string,
    @Body() dto: UpdateChildDto,
  ) {
    return this.families.updateChild(user, childId, dto);
  }
}
