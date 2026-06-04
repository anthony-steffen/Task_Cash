import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  RewardType,
  StatementStatus,
  TaskAssignmentStatus,
  UserRole,
  Prisma,
} from '@prisma/client';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { getMonthKey } from '../common/utils/month';
import { PrismaService } from '../prisma/prisma.service';
import { ApproveTaskDto } from './dto/approve-task.dto';
import { CreateTaskDto } from './dto/create-task.dto';
import { RejectTaskDto } from './dto/reject-task.dto';
import { SubmitTaskDto } from './dto/submit-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: RequestUser) {
    const familyId = this.requireFamily(user);

    if (user.role === UserRole.CHILD) {
      const child = await this.getChildForUser(user);
      return this.prisma.taskAssignment.findMany({
        where: {
          childId: child.id,
          task: { familyId, deletedAt: null },
        },
        include: {
          task: true,
          completion: true,
        },
        orderBy: [{ status: 'asc' }, { scheduledFor: 'asc' }],
      });
    }

    return this.prisma.task.findMany({
      where: { familyId, deletedAt: null },
      include: {
        assignments: {
          include: {
            child: true,
            completion: true,
          },
          orderBy: { scheduledFor: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(user: RequestUser, dto: CreateTaskDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);

    const children = await this.prisma.childProfile.findMany({
      where: { id: { in: dto.childIds }, familyId, deletedAt: null },
    });
    if (children.length !== dto.childIds.length) {
      throw new BadRequestException('One or more dependents are invalid');
    }

    const scheduledFor = dto.dueAt ? new Date(dto.dueAt) : new Date();
    const expiresAt = dto.expiresAt ? new Date(dto.expiresAt) : dto.dueAt ? new Date(dto.dueAt) : null;

    const task = await this.prisma.task.create({
      data: {
        familyId,
        title: dto.title,
        description: dto.description,
        rewardCents: dto.rewardCents,
        frequency: dto.frequency,
        category: dto.category,
        difficulty: dto.difficulty,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : null,
        requiresApproval: dto.requiresApproval ?? true,
        allowPhotoProof: dto.allowPhotoProof ?? false,
        createdById: user.id,
        assignments: {
          create: children.map((child) => ({
            childId: child.id,
            scheduledFor,
            expiresAt,
          })),
        },
      },
      include: {
        assignments: { include: { child: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: 'TASK_CREATED',
        entity: 'Task',
        entityId: task.id,
        metadata: { childIds: dto.childIds, rewardCents: dto.rewardCents },
      },
    });

    return task;
  }

  async update(user: RequestUser, taskId: string, dto: UpdateTaskDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, familyId, deletedAt: null },
      include: { assignments: { where: { status: TaskAssignmentStatus.APPROVED } } },
    });

    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const updated = await this.prisma.task.update({
      where: { id: taskId },
      data: {
        title: dto.title,
        description: dto.description,
        rewardCents: dto.rewardCents,
        frequency: dto.frequency,
        category: dto.category,
        difficulty: dto.difficulty,
        dueAt: dto.dueAt ? new Date(dto.dueAt) : undefined,
        requiresApproval: dto.requiresApproval,
        allowPhotoProof: dto.allowPhotoProof,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: task.assignments.length > 0 ? 'APPROVED_TASK_TEMPLATE_UPDATED' : 'TASK_UPDATED',
        entity: 'Task',
        entityId: taskId,
        metadata: { ...dto },
      },
    });

    return updated;
  }

  async softDelete(user: RequestUser, taskId: string) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const task = await this.prisma.task.findFirst({
      where: { id: taskId, familyId, deletedAt: null },
    });
    if (!task) {
      throw new NotFoundException('Task not found');
    }

    const deleted = await this.prisma.task.update({
      where: { id: taskId },
      data: { deletedAt: new Date(), isActive: false },
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: 'TASK_SOFT_DELETED',
        entity: 'Task',
        entityId: taskId,
      },
    });

    return deleted;
  }

  async submitAssignment(user: RequestUser, assignmentId: string, dto: SubmitTaskDto) {
    if (user.role !== UserRole.CHILD) {
      throw new ForbiddenException('Only dependents can submit task completion');
    }

    const child = await this.getChildForUser(user);
    const assignment = await this.prisma.taskAssignment.findFirst({
      where: { id: assignmentId, childId: child.id },
      include: { task: true },
    });

    if (!assignment || assignment.task.familyId !== child.familyId || assignment.task.deletedAt) {
      throw new NotFoundException('Assignment not found');
    }

    if (assignment.status === TaskAssignmentStatus.APPROVED) {
      throw new BadRequestException('Assignment is already approved');
    }
    if (assignment.status === TaskAssignmentStatus.SUBMITTED) {
      throw new BadRequestException('Assignment is already waiting for approval');
    }
    if (assignment.expiresAt && assignment.expiresAt < new Date()) {
      await this.prisma.taskAssignment.update({
        where: { id: assignment.id },
        data: { status: TaskAssignmentStatus.EXPIRED },
      });
      throw new BadRequestException('Assignment is expired');
    }

    if (!assignment.task.allowPhotoProof && dto.proofPhotoUrl) {
      throw new BadRequestException('This task does not accept proof photos');
    }

    if (!assignment.task.requiresApproval) {
      return this.autoApproveAssignment(user, assignment.id, dto);
    }

    const submitted = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.taskAssignment.update({
        where: { id: assignment.id },
        data: {
          status: TaskAssignmentStatus.SUBMITTED,
          submittedAt: new Date(),
          submittedById: user.id,
          note: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
          rejectionReason: null,
        },
        include: { task: true, child: true, completion: true },
      });

      await tx.taskCompletion.upsert({
        where: { assignmentId: assignment.id },
        create: {
          assignmentId: assignment.id,
          childId: child.id,
          observation: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
          status: TaskAssignmentStatus.SUBMITTED,
        },
        update: {
          observation: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
          status: TaskAssignmentStatus.SUBMITTED,
          submittedAt: new Date(),
          rejectionReason: null,
        },
      });

      await tx.notification.create({
        data: {
          familyId: child.familyId,
          userId: assignment.task.createdById,
          title: 'Task ready for approval',
          message: `${child.name} submitted "${assignment.task.title}".`,
        },
      });

      await tx.auditLog.create({
        data: {
          familyId: child.familyId,
          actorId: user.id,
          action: 'TASK_SUBMITTED',
          entity: 'TaskAssignment',
          entityId: assignment.id,
        },
      });

      return updated;
    });

    return submitted;
  }

  async pendingApprovals(user: RequestUser) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    return this.prisma.taskAssignment.findMany({
      where: {
        status: TaskAssignmentStatus.SUBMITTED,
        task: { familyId, deletedAt: null },
      },
      include: {
        task: true,
        child: true,
        completion: true,
        submittedBy: { select: { id: true, name: true, email: true } },
      },
      orderBy: { submittedAt: 'asc' },
    });
  }

  async approveAssignment(user: RequestUser, assignmentId: string, dto: ApproveTaskDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const assignment = await this.prisma.taskAssignment.findFirst({
      where: { id: assignmentId, task: { familyId, deletedAt: null } },
      include: { task: true, child: true },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }
    if (assignment.status === TaskAssignmentStatus.APPROVED) {
      throw new BadRequestException('Assignment is already approved');
    }
    if (assignment.status === TaskAssignmentStatus.EXPIRED) {
      throw new BadRequestException('Expired assignments cannot be approved');
    }

    const approvedRewardCents = dto.approvedRewardCents ?? assignment.task.rewardCents;
    return this.approveWithLedger({
      familyId,
      assignmentId: assignment.id,
      childId: assignment.childId,
      actorId: user.id,
      approvedRewardCents,
      auditAction: 'TASK_APPROVED',
      auditMetadata: { note: dto.note, adjusted: approvedRewardCents !== assignment.task.rewardCents },
    });
  }

  async rejectAssignment(user: RequestUser, assignmentId: string, dto: RejectTaskDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const assignment = await this.prisma.taskAssignment.findFirst({
      where: { id: assignmentId, task: { familyId, deletedAt: null } },
      include: { completion: true },
    });

    if (!assignment) {
      throw new NotFoundException('Assignment not found');
    }
    if (assignment.status === TaskAssignmentStatus.APPROVED) {
      throw new BadRequestException('Approved assignments cannot be rejected');
    }

    const rejected = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.taskAssignment.update({
        where: { id: assignment.id },
        data: {
          status: TaskAssignmentStatus.REJECTED,
          rejectedAt: new Date(),
          reviewedById: user.id,
          rejectionReason: dto.reason,
        },
        include: { task: true, child: true, completion: true },
      });

      await tx.taskCompletion.upsert({
        where: { assignmentId: assignment.id },
        create: {
          assignmentId: assignment.id,
          childId: assignment.childId,
          status: TaskAssignmentStatus.REJECTED,
          reviewedAt: new Date(),
          reviewerId: user.id,
          rejectionReason: dto.reason,
        },
        update: {
          status: TaskAssignmentStatus.REJECTED,
          reviewedAt: new Date(),
          reviewerId: user.id,
          rejectionReason: dto.reason,
        },
      });

      await tx.auditLog.create({
        data: {
          familyId,
          actorId: user.id,
          action: 'TASK_REJECTED',
          entity: 'TaskAssignment',
          entityId: assignment.id,
          metadata: { reason: dto.reason },
        },
      });

      return updated;
    });

    return rejected;
  }

  private async autoApproveAssignment(user: RequestUser, assignmentId: string, dto: SubmitTaskDto) {
    const child = await this.getChildForUser(user);
    const assignment = await this.prisma.taskAssignment.findFirstOrThrow({
      where: { id: assignmentId, childId: child.id },
      include: { task: true },
    });

    await this.prisma.$transaction(async (tx) => {
      await tx.taskAssignment.update({
        where: { id: assignmentId },
        data: {
          submittedAt: new Date(),
          submittedById: user.id,
          note: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
        },
      });

      await tx.taskCompletion.upsert({
        where: { assignmentId },
        create: {
          assignmentId,
          childId: child.id,
          observation: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
          status: TaskAssignmentStatus.SUBMITTED,
        },
        update: {
          observation: dto.observation,
          proofPhotoUrl: dto.proofPhotoUrl,
          status: TaskAssignmentStatus.SUBMITTED,
          submittedAt: new Date(),
        },
      });
    });

    return this.approveWithLedger({
      familyId: child.familyId,
      assignmentId,
      childId: child.id,
      actorId: user.id,
      approvedRewardCents: assignment.task.rewardCents,
      auditAction: 'TASK_AUTO_APPROVED',
      auditMetadata: { requiresApproval: false },
    });
  }

  private async approveWithLedger(params: {
    familyId: string;
    assignmentId: string;
    childId: string;
    actorId: string;
    approvedRewardCents: number;
    auditAction: string;
    auditMetadata?: Prisma.InputJsonObject;
  }) {
    const monthKey = getMonthKey();

    return this.prisma.$transaction(async (tx) => {
      const existingStatement = await tx.monthlyStatement.findUnique({
        where: {
          familyId_childId_monthKey: {
            familyId: params.familyId,
            childId: params.childId,
            monthKey,
          },
        },
      });

      if (existingStatement && existingStatement.status !== StatementStatus.OPEN) {
        throw new BadRequestException('Monthly statement is already closed');
      }

      const statement = existingStatement
        ? await tx.monthlyStatement.update({
            where: { id: existingStatement.id },
            data: {
              totalApprovedCents: { increment: params.approvedRewardCents },
            },
          })
        : await tx.monthlyStatement.create({
            data: {
              familyId: params.familyId,
              childId: params.childId,
              monthKey,
              totalApprovedCents: params.approvedRewardCents,
            },
          });

      const updated = await tx.taskAssignment.update({
        where: { id: params.assignmentId },
        data: {
          status: TaskAssignmentStatus.APPROVED,
          approvedAt: new Date(),
          reviewedById: params.actorId,
          approvedRewardCents: params.approvedRewardCents,
          rejectionReason: null,
        },
        include: { task: true, child: true, completion: true },
      });

      await tx.taskCompletion.upsert({
        where: { assignmentId: params.assignmentId },
        create: {
          assignmentId: params.assignmentId,
          childId: params.childId,
          status: TaskAssignmentStatus.APPROVED,
          reviewedAt: new Date(),
          reviewerId: params.actorId,
        },
        update: {
          status: TaskAssignmentStatus.APPROVED,
          reviewedAt: new Date(),
          reviewerId: params.actorId,
          rejectionReason: null,
        },
      });

      const audit = await tx.auditLog.create({
        data: {
          familyId: params.familyId,
          actorId: params.actorId,
          action: params.auditAction,
          entity: 'TaskAssignment',
          entityId: params.assignmentId,
          metadata: params.auditMetadata,
        },
      });

      await tx.rewardTransaction.create({
        data: {
          familyId: params.familyId,
          childId: params.childId,
          assignmentId: params.assignmentId,
          statementId: statement.id,
          amountCents: params.approvedRewardCents,
          type: RewardType.EARNED,
          monthKey,
          description: `Approved task reward`,
          createdById: params.actorId,
          auditLogId: audit.id,
        },
      });

      await tx.childProfile.update({
        where: { id: params.childId },
        data: {
          xp: { increment: Math.max(1, Math.floor(params.approvedRewardCents / 100)) },
          streakDays: { increment: 1 },
        },
      });

      if (params.approvedRewardCents >= 2000) {
        await tx.badge.upsert({
          where: {
            childId_ruleKey: {
              childId: params.childId,
              ruleKey: 'BIG_REWARD',
            },
          },
          create: {
            familyId: params.familyId,
            childId: params.childId,
            name: 'Big Win',
            description: 'Earned a high-value task reward.',
            icon: 'Trophy',
            ruleKey: 'BIG_REWARD',
          },
          update: {},
        });
      }

      return updated;
    });
  }

  private requireFamily(user: RequestUser): string {
    if (!user.familyId) {
      throw new ForbiddenException('User is not linked to a family');
    }
    return user.familyId;
  }

  private ensureAdmin(user: RequestUser) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only guardians can perform this action');
    }
  }

  private async getChildForUser(user: RequestUser) {
    const familyId = this.requireFamily(user);
    const child = await this.prisma.childProfile.findFirst({
      where: { userId: user.id, familyId, deletedAt: null },
    });
    if (!child) {
      throw new ForbiddenException('Dependent profile not found');
    }
    return child;
  }
}
