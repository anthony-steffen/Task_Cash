import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RewardType, TaskAssignmentStatus, UserRole } from '@prisma/client';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { getMonthKey } from '../common/utils/month';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class RewardsService {
  constructor(private readonly prisma: PrismaService) {}

  async wallet(user: RequestUser, childId?: string) {
    const familyId = this.requireFamily(user);
    const monthKey = getMonthKey();
    const childIds = await this.resolveChildIds(user, childId);

    const children = await this.prisma.childProfile.findMany({
      where: { id: { in: childIds }, familyId, deletedAt: null },
      include: {
        badges: { orderBy: { awardedAt: 'desc' }, take: 6 },
      },
    });

    const wallets = await Promise.all(
      children.map(async (child) => {
        const [statement, transactions, completed, pending, rejected] = await Promise.all([
          this.prisma.monthlyStatement.findUnique({
            where: {
              familyId_childId_monthKey: {
                familyId,
                childId: child.id,
                monthKey,
              },
            },
          }),
          this.prisma.rewardTransaction.findMany({
            where: {
              familyId,
              childId: child.id,
              monthKey,
              type: { in: [RewardType.EARNED, RewardType.ADJUSTMENT] },
            },
            include: { assignment: { include: { task: true } } },
            orderBy: { occurredAt: 'desc' },
          }),
          this.prisma.taskAssignment.count({
            where: { childId: child.id, status: TaskAssignmentStatus.APPROVED },
          }),
          this.prisma.taskAssignment.count({
            where: {
              childId: child.id,
              status: { in: [TaskAssignmentStatus.PENDING, TaskAssignmentStatus.SUBMITTED] },
            },
          }),
          this.prisma.taskAssignment.count({
            where: { childId: child.id, status: TaskAssignmentStatus.REJECTED },
          }),
        ]);

        const balanceCents =
          statement?.totalApprovedCents ??
          transactions.reduce((sum, transaction) => sum + transaction.amountCents, 0);

        return {
          child,
          monthKey,
          balanceCents,
          projectedPaymentCents: balanceCents,
          statementStatus: statement?.status ?? 'OPEN',
          completed,
          pending,
          rejected,
          goalProgress:
            child.monthlyGoalCents > 0
              ? Math.min(100, Math.round((balanceCents / child.monthlyGoalCents) * 100))
              : 100,
          transactions,
        };
      }),
    );

    const ranking = [...wallets]
      .sort((a, b) => b.balanceCents - a.balanceCents)
      .map((wallet, index) => ({
        rank: index + 1,
        childId: wallet.child.id,
        name: wallet.child.name,
        balanceCents: wallet.balanceCents,
      }));

    return { monthKey, wallets, ranking };
  }

  private async resolveChildIds(user: RequestUser, childId?: string) {
    const familyId = this.requireFamily(user);

    if (user.role === UserRole.CHILD) {
      const child = await this.prisma.childProfile.findFirst({
        where: { userId: user.id, familyId, deletedAt: null },
      });
      if (!child) {
        throw new ForbiddenException('Dependent profile not found');
      }
      if (childId && childId !== child.id) {
        throw new ForbiddenException('Dependents can only access their own wallet');
      }
      return [child.id];
    }

    if (childId) {
      const child = await this.prisma.childProfile.findFirst({
        where: { id: childId, familyId, deletedAt: null },
      });
      if (!child) {
        throw new NotFoundException('Dependent not found');
      }
      return [child.id];
    }

    const children = await this.prisma.childProfile.findMany({
      where: { familyId, deletedAt: null },
      select: { id: true },
    });
    return children.map((child) => child.id);
  }

  private requireFamily(user: RequestUser): string {
    if (!user.familyId) {
      throw new ForbiddenException('User is not linked to a family');
    }
    return user.familyId;
  }
}
