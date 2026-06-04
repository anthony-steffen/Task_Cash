import { PrismaClient, RewardType, TaskAssignmentStatus, UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function monthKey(date = new Date()) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
}

async function main() {
  const guardianEmail = 'responsavel@taskcash.dev';
  const existing = await prisma.user.findUnique({ where: { email: guardianEmail } });
  if (existing) {
    console.log('Seed data already exists.');
    return;
  }

  const passwordHash = await bcrypt.hash('TaskCash123!', 12);
  const guardian = await prisma.user.create({
    data: {
      email: guardianEmail,
      passwordHash,
      name: 'Anthony Steffen',
      role: UserRole.ADMIN,
    },
  });

  const family = await prisma.family.create({
    data: {
      name: 'Familia Steffen',
      inviteCode: 'TASKCASH',
      ownerId: guardian.id,
    },
  });

  await prisma.user.update({
    where: { id: guardian.id },
    data: { familyId: family.id },
  });

  const childUser = await prisma.user.create({
    data: {
      email: 'lia@taskcash.dev',
      passwordHash,
      name: 'Lia',
      role: UserRole.CHILD,
      familyId: family.id,
    },
  });

  const lia = await prisma.childProfile.create({
    data: {
      familyId: family.id,
      guardianId: guardian.id,
      userId: childUser.id,
      name: 'Lia',
      age: 11,
      monthlyGoalCents: 12000,
      level: 3,
      streakDays: 5,
      xp: 280,
    },
  });

  const theo = await prisma.childProfile.create({
    data: {
      familyId: family.id,
      guardianId: guardian.id,
      name: 'Theo',
      age: 7,
      monthlyGoalCents: 8000,
      level: 2,
      streakDays: 2,
      xp: 120,
    },
  });

  const today = new Date();
  const tasks = await Promise.all([
    prisma.task.create({
      data: {
        familyId: family.id,
        createdById: guardian.id,
        title: 'Arrumar o quarto',
        description: 'Cama feita, roupas guardadas e mesa limpa.',
        rewardCents: 600,
        frequency: 'DAILY',
        category: 'HOUSE',
        difficulty: 'EASY',
        dueAt: today,
        allowPhotoProof: true,
        assignments: {
          create: [
            { childId: lia.id, scheduledFor: today },
            { childId: theo.id, scheduledFor: today },
          ],
        },
      },
    }),
    prisma.task.create({
      data: {
        familyId: family.id,
        createdById: guardian.id,
        title: 'Ler 20 minutos',
        description: 'Registrar o livro lido no comentario.',
        rewardCents: 900,
        frequency: 'DAILY',
        category: 'STUDIES',
        difficulty: 'MEDIUM',
        dueAt: today,
        assignments: {
          create: [{ childId: lia.id, scheduledFor: today }],
        },
      },
    }),
    prisma.task.create({
      data: {
        familyId: family.id,
        createdById: guardian.id,
        title: 'Ajudar na louca',
        rewardCents: 1200,
        frequency: 'WEEKLY',
        category: 'RESPONSIBILITY',
        difficulty: 'HARD',
        dueAt: today,
        assignments: {
          create: [{ childId: lia.id, scheduledFor: today }],
        },
      },
    }),
  ]);

  const assignmentToSubmit = await prisma.taskAssignment.findFirstOrThrow({
    where: { taskId: tasks[0].id, childId: lia.id },
  });
  await prisma.taskAssignment.update({
    where: { id: assignmentToSubmit.id },
    data: {
      status: TaskAssignmentStatus.SUBMITTED,
      submittedAt: today,
      submittedById: childUser.id,
      note: 'Quarto organizado antes da escola.',
    },
  });
  await prisma.taskCompletion.create({
    data: {
      assignmentId: assignmentToSubmit.id,
      childId: lia.id,
      observation: 'Quarto organizado antes da escola.',
      status: TaskAssignmentStatus.SUBMITTED,
    },
  });

  const approvedAssignment = await prisma.taskAssignment.findFirstOrThrow({
    where: { taskId: tasks[1].id, childId: lia.id },
  });
  const statement = await prisma.monthlyStatement.create({
    data: {
      familyId: family.id,
      childId: lia.id,
      monthKey: monthKey(),
      totalApprovedCents: 900,
    },
  });
  const audit = await prisma.auditLog.create({
    data: {
      familyId: family.id,
      actorId: guardian.id,
      action: 'TASK_APPROVED',
      entity: 'TaskAssignment',
      entityId: approvedAssignment.id,
      metadata: { seed: true },
    },
  });
  await prisma.taskAssignment.update({
    where: { id: approvedAssignment.id },
    data: {
      status: TaskAssignmentStatus.APPROVED,
      approvedAt: today,
      reviewedById: guardian.id,
      approvedRewardCents: 900,
    },
  });
  await prisma.taskCompletion.create({
    data: {
      assignmentId: approvedAssignment.id,
      childId: lia.id,
      status: TaskAssignmentStatus.APPROVED,
      reviewedAt: today,
      reviewerId: guardian.id,
    },
  });
  await prisma.rewardTransaction.create({
    data: {
      familyId: family.id,
      childId: lia.id,
      assignmentId: approvedAssignment.id,
      statementId: statement.id,
      amountCents: 900,
      type: RewardType.EARNED,
      monthKey: monthKey(),
      description: 'Seed approved task reward',
      createdById: guardian.id,
      auditLogId: audit.id,
    },
  });

  await prisma.badge.create({
    data: {
      familyId: family.id,
      childId: lia.id,
      name: 'Sequencia ativa',
      description: 'Completou tarefas por varios dias seguidos.',
      icon: 'Flame',
      ruleKey: 'ACTIVE_STREAK',
    },
  });

  console.log('Seed data created.');
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
