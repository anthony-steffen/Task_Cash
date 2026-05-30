import { ForbiddenException, Injectable } from '@nestjs/common';
import { RewardType, TaskAssignmentStatus, UserRole } from '@prisma/client';
import { RequestUser } from '../common/decorators/current-user.decorator';
import { getMonthKey } from '../common/utils/month';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DashboardService {
  constructor(private readonly prisma: PrismaService) {}

  async guardian(user: RequestUser) {
    this.ensureAdmin(user);
    const familyId = this.requireFamily(user);
    const monthKey = getMonthKey();
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [children, pendingApprovals, completedToday, statements, payments, approvedThisWeek] =
      await Promise.all([
        this.prisma.childProfile.findMany({
          where: { familyId, deletedAt: null },
          include: { badges: { orderBy: { awardedAt: 'desc' }, take: 3 } },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.taskAssignment.findMany({
          where: {
            status: TaskAssignmentStatus.SUBMITTED,
            task: { familyId, deletedAt: null },
          },
          include: { task: true, child: true, completion: true },
          orderBy: { submittedAt: 'asc' },
          take: 8,
        }),
        this.prisma.taskAssignment.count({
          where: {
            status: TaskAssignmentStatus.APPROVED,
            approvedAt: { gte: today },
            task: { familyId },
          },
        }),
        this.prisma.monthlyStatement.findMany({
          where: { familyId, monthKey },
          include: { child: true },
        }),
        this.prisma.paymentRecord.findMany({
          where: { familyId },
          include: { child: true, statement: true },
          orderBy: { paidAt: 'desc' },
          take: 6,
        }),
        this.prisma.taskAssignment.findMany({
          where: {
            status: TaskAssignmentStatus.APPROVED,
            approvedAt: {
              gte: new Date(Date.now() - 1000 * 60 * 60 * 24 * 6),
            },
            task: { familyId },
          },
          include: { child: true },
        }),
      ]);

    const totalsByChild = children.map((child) => {
      const statement = statements.find((item) => item.childId === child.id);
      return {
        childId: child.id,
        name: child.name,
        avatarUrl: child.avatarUrl,
        balanceCents: statement?.totalApprovedCents ?? 0,
        goalCents: child.monthlyGoalCents,
        level: child.level,
        streakDays: child.streakDays,
        badges: child.badges,
      };
    });

    const weeklyPerformance = Array.from({ length: 7 }).map((_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const dayKey = date.toISOString().slice(0, 10);
      return {
        day: dayKey,
        total: approvedThisWeek.filter(
          (assignment) => assignment.approvedAt?.toISOString().slice(0, 10) === dayKey,
        ).length,
      };
    });

    return {
      monthKey,
      totalsByChild,
      pendingApprovals,
      totalProjectedCents: totalsByChild.reduce((sum, child) => sum + child.balanceCents, 0),
      completedToday,
      weeklyPerformance,
      paymentHistory: payments,
    };
  }

  async child(user: RequestUser) {
    const familyId = this.requireFamily(user);
    if (user.role !== UserRole.CHILD) {
      throw new ForbiddenException('Only dependents can access this dashboard');
    }

    const child = await this.prisma.childProfile.findFirst({
      where: { userId: user.id, familyId, deletedAt: null },
      include: { badges: { orderBy: { awardedAt: 'desc' } } },
    });
    if (!child) {
      throw new ForbiddenException('Dependent profile not found');
    }

    const monthKey = getMonthKey();
    const [statement, upcomingTasks, completedTasks, transactions, ranking] = await Promise.all([
      this.prisma.monthlyStatement.findUnique({
        where: { familyId_childId_monthKey: { familyId, childId: child.id, monthKey } },
      }),
      this.prisma.taskAssignment.findMany({
        where: {
          childId: child.id,
          status: { in: [TaskAssignmentStatus.PENDING, TaskAssignmentStatus.REJECTED] },
          task: { deletedAt: null },
        },
        include: { task: true, completion: true },
        orderBy: { scheduledFor: 'asc' },
        take: 8,
      }),
      this.prisma.taskAssignment.findMany({
        where: { childId: child.id, status: TaskAssignmentStatus.APPROVED },
        include: { task: true },
        orderBy: { approvedAt: 'desc' },
        take: 8,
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
        take: 10,
      }),
      this.prisma.monthlyStatement.findMany({
        where: { familyId, monthKey },
        include: { child: true },
        orderBy: { totalApprovedCents: 'desc' },
      }),
    ]);

    const balanceCents = statement?.totalApprovedCents ?? 0;
    return {
      child,
      monthKey,
      balanceCents,
      goalProgress:
        child.monthlyGoalCents > 0
          ? Math.min(100, Math.round((balanceCents / child.monthlyGoalCents) * 100))
          : 100,
      upcomingTasks,
      completedTasks,
      transactions,
      ranking: ranking.map((item, index) => ({
        rank: index + 1,
        childId: item.childId,
        name: item.child.name,
        balanceCents: item.totalApprovedCents,
      })),
      motivation:
        balanceCents >= child.monthlyGoalCents
          ? 'Goal reached. Great consistency.'
          : 'One task at a time. Your progress is growing.',
    };
  }

  private requireFamily(user: RequestUser): string {
    if (!user.familyId) {
      throw new ForbiddenException('User is not linked to a family');
    }
    return user.familyId;
  }

  private ensureAdmin(user: RequestUser) {
    if (user.role !== UserRole.ADMIN) {
      throw new ForbiddenException('Only guardians can access this dashboard');
    }
  }
}
