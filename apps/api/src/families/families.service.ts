import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { CreateChildDto } from './dto/create-child.dto';
import { UpdateChildDto } from './dto/update-child.dto';
import { UpdateFamilyDto } from './dto/update-family.dto';

@Injectable()
export class FamiliesService {
  constructor(private readonly prisma: PrismaService) {}

  async current(user: RequestUser) {
    const familyId = this.requireFamily(user);
    return this.prisma.family.findUniqueOrThrow({
      where: { id: familyId },
      include: {
        owner: { select: { id: true, name: true, email: true } },
        children: {
          where: { deletedAt: null },
          orderBy: { createdAt: 'asc' },
          include: {
            user: { select: { id: true, email: true, role: true } },
            badges: { orderBy: { awardedAt: 'desc' }, take: 3 },
          },
        },
      },
    });
  }

  async updateCurrent(user: RequestUser, dto: UpdateFamilyDto) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only guardians can update family settings');
    }

    const familyId = this.requireFamily(user);
    const updated = await this.prisma.family.update({
      where: { id: familyId },
      data: dto,
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: 'FAMILY_UPDATED',
        entity: 'Family',
        entityId: familyId,
        metadata: { ...dto },
      },
    });

    return updated;
  }

  async listChildren(user: RequestUser) {
    const familyId = this.requireFamily(user);

    if (user.role === UserRole.CHILD) {
      const own = await this.prisma.childProfile.findFirst({
        where: { userId: user.id, familyId, deletedAt: null },
        include: { badges: true },
      });
      return own ? [own] : [];
    }

    return this.prisma.childProfile.findMany({
      where: { familyId, deletedAt: null },
      include: {
        user: { select: { id: true, email: true, role: true } },
        badges: { orderBy: { awardedAt: 'desc' } },
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  async createChild(user: RequestUser, dto: CreateChildDto) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only guardians can add dependents');
    }

    const familyId = this.requireFamily(user);
    if (dto.email && !dto.password) {
      throw new BadRequestException('Password is required when email is provided');
    }

    const child = await this.prisma.$transaction(async (tx) => {
      const childUser = dto.email
        ? await tx.user.create({
            data: {
              email: dto.email.toLowerCase(),
              passwordHash: await bcrypt.hash(dto.password!, 12),
              name: dto.name,
              role: UserRole.CHILD,
              familyId,
              avatarUrl: dto.avatarUrl,
            },
          })
        : null;

      const created = await tx.childProfile.create({
        data: {
          familyId,
          guardianId: user.id,
          userId: childUser?.id,
          name: dto.name,
          age: dto.age,
          avatarUrl: dto.avatarUrl,
          monthlyGoalCents: dto.monthlyGoalCents ?? 10000,
        },
        include: {
          user: { select: { id: true, email: true, role: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          familyId,
          actorId: user.id,
          action: 'CHILD_CREATED',
          entity: 'ChildProfile',
          entityId: created.id,
          metadata: { hasLogin: Boolean(childUser) },
        },
      });

      return created;
    });

    return child;
  }

  async updateChild(user: RequestUser, childId: string, dto: UpdateChildDto) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only guardians can update dependents');
    }

    const familyId = this.requireFamily(user);
    const child = await this.prisma.childProfile.findFirst({
      where: { id: childId, familyId, deletedAt: null },
    });

    if (!child) {
      throw new NotFoundException('Dependent not found');
    }

    const updated = await this.prisma.childProfile.update({
      where: { id: childId },
      data: dto,
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: 'CHILD_UPDATED',
        entity: 'ChildProfile',
        entityId: childId,
        metadata: { ...dto },
      },
    });

    return updated;
  }

  requireFamily(user: RequestUser): string {
    if (!user.familyId) {
      throw new ForbiddenException('User is not linked to a family');
    }
    return user.familyId;
  }
}
