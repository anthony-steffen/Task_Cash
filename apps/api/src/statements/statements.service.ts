import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { RewardType, StatementStatus, UserRole } from '@prisma/client';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { getMonthKey } from '../common/utils/month';
import { requireExplicitConfirmation } from '../common/utils/policy';
import { PrismaService } from '../prisma/prisma.service';
import { CloseMonthDto } from './dto/close-month.dto';
import { MarkPaidDto } from './dto/mark-paid.dto';
import { ReopenStatementDto } from './dto/reopen-statement.dto';

@Injectable()
export class StatementsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(user: RequestUser) {
    const familyId = this.requireFamily(user);

    if (user.role === UserRole.CHILD) {
      const child = await this.getChildForUser(user);
      return this.prisma.monthlyStatement.findMany({
        where: { familyId, childId: child.id },
        include: { child: true, paymentRecord: true },
        orderBy: { monthKey: 'desc' },
      });
    }

    return this.prisma.monthlyStatement.findMany({
      where: { familyId },
      include: { child: true, paymentRecord: true },
      orderBy: [{ monthKey: 'desc' }, { child: { name: 'asc' } }],
    });
  }

  async closeMonth(user: RequestUser, childId: string, dto: CloseMonthDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const monthKey = dto.monthKey ?? getMonthKey();
    const child = await this.prisma.childProfile.findFirst({
      where: { id: childId, familyId, deletedAt: null },
    });
    if (!child) {
      throw new NotFoundException('Dependent not found');
    }

    const total = await this.prisma.rewardTransaction.aggregate({
      where: {
        familyId,
        childId,
        monthKey,
        type: { in: [RewardType.EARNED, RewardType.ADJUSTMENT] },
      },
      _sum: { amountCents: true },
    });

    const totalApprovedCents = total._sum.amountCents ?? 0;

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.monthlyStatement.findUnique({
        where: { familyId_childId_monthKey: { familyId, childId, monthKey } },
      });

      if (existing?.status === StatementStatus.PAID) {
        throw new BadRequestException('Paid statements cannot be closed again');
      }

      const statement = existing
        ? await tx.monthlyStatement.update({
            where: { id: existing.id },
            data: {
              status: StatementStatus.CLOSED,
              totalApprovedCents,
              frozenAt: new Date(),
              closedById: user.id,
            },
          })
        : await tx.monthlyStatement.create({
            data: {
              familyId,
              childId,
              monthKey,
              status: StatementStatus.CLOSED,
              totalApprovedCents,
              frozenAt: new Date(),
              closedById: user.id,
            },
          });

      await tx.auditLog.create({
        data: {
          familyId,
          actorId: user.id,
          action: 'MONTH_CLOSED',
          entity: 'MonthlyStatement',
          entityId: statement.id,
          metadata: { monthKey, totalApprovedCents },
        },
      });

      return statement;
    });
  }

  async reopen(user: RequestUser, statementId: string, dto: ReopenStatementDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    try {
      requireExplicitConfirmation(dto.confirm);
    } catch {
      throw new BadRequestException('Explicit confirmation is required');
    }

    const statement = await this.prisma.monthlyStatement.findFirst({
      where: { id: statementId, familyId },
    });
    if (!statement) {
      throw new NotFoundException('Statement not found');
    }
    if (statement.status === StatementStatus.PAID) {
      throw new BadRequestException('Paid statements cannot be reopened');
    }

    const reopened = await this.prisma.monthlyStatement.update({
      where: { id: statement.id },
      data: {
        status: StatementStatus.OPEN,
        reopenedAt: new Date(),
        frozenAt: null,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        familyId,
        actorId: user.id,
        action: 'MONTH_REOPENED',
        entity: 'MonthlyStatement',
        entityId: statement.id,
        metadata: { monthKey: statement.monthKey },
      },
    });

    return reopened;
  }

  async markPaid(user: RequestUser, statementId: string, dto: MarkPaidDto) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const statement = await this.prisma.monthlyStatement.findFirst({
      where: { id: statementId, familyId },
      include: { paymentRecord: true },
    });

    if (!statement) {
      throw new NotFoundException('Statement not found');
    }
    if (statement.status !== StatementStatus.CLOSED) {
      throw new BadRequestException('Only closed statements can be marked as paid');
    }
    if (statement.paymentRecord) {
      throw new BadRequestException('Statement already has a payment record');
    }

    const amountCents = dto.amountCents ?? statement.totalApprovedCents;
    const paidAt = dto.paidAt ? new Date(dto.paidAt) : new Date();

    return this.prisma.$transaction(async (tx) => {
      const payment = await tx.paymentRecord.create({
        data: {
          familyId,
          childId: statement.childId,
          statementId: statement.id,
          amountCents,
          method: dto.method,
          notes: dto.notes,
          paidAt,
          responsibleId: user.id,
        },
      });

      const updated = await tx.monthlyStatement.update({
        where: { id: statement.id },
        data: {
          status: StatementStatus.PAID,
          paidAt,
        },
      });

      const audit = await tx.auditLog.create({
        data: {
          familyId,
          actorId: user.id,
          action: 'PAYMENT_MARKED_PAID',
          entity: 'PaymentRecord',
          entityId: payment.id,
          metadata: { amountCents, method: dto.method, monthKey: statement.monthKey },
        },
      });

      await tx.rewardTransaction.create({
        data: {
          familyId,
          childId: statement.childId,
          statementId: statement.id,
          amountCents: -amountCents,
          type: RewardType.PAYMENT,
          monthKey: statement.monthKey,
          description: 'Monthly reward payment',
          createdById: user.id,
          auditLogId: audit.id,
        },
      });

      return { statement: updated, payment };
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
