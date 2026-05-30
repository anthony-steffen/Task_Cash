export type UserRole = 'ADMIN' | 'CHILD';
export type Frequency = 'ONCE' | 'DAILY' | 'WEEKLY' | 'MONTHLY';
export type TaskCategory =
  | 'HOUSE'
  | 'STUDIES'
  | 'BEHAVIOR'
  | 'HEALTH'
  | 'RESPONSIBILITY'
  | 'EXTRA';
export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD' | 'EPIC';
export type AssignmentStatus = 'PENDING' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'EXPIRED';
export type StatementStatus = 'OPEN' | 'CLOSED' | 'PAID';

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  familyId: string | null;
  avatarUrl?: string | null;
};

export type Session = {
  accessToken: string;
  refreshToken: string;
  user: AuthUser;
};

export type ChildProfile = {
  id: string;
  name: string;
  age: number;
  avatarUrl?: string | null;
  monthlyGoalCents: number;
  level: number;
  streakDays: number;
  xp: number;
  badges?: Badge[];
};

export type Badge = {
  id: string;
  name: string;
  description: string;
  icon: string;
  awardedAt: string;
};

export type Task = {
  id: string;
  title: string;
  description?: string | null;
  rewardCents: number;
  frequency: Frequency;
  category: TaskCategory;
  difficulty: Difficulty;
  dueAt?: string | null;
  requiresApproval: boolean;
  allowPhotoProof: boolean;
  assignments?: TaskAssignment[];
};

export type TaskAssignment = {
  id: string;
  status: AssignmentStatus;
  scheduledFor: string;
  submittedAt?: string | null;
  approvedAt?: string | null;
  note?: string | null;
  approvedRewardCents?: number | null;
  rejectionReason?: string | null;
  task: Task;
  child?: ChildProfile;
  completion?: TaskCompletion | null;
};

export type TaskCompletion = {
  id: string;
  observation?: string | null;
  proofPhotoUrl?: string | null;
  status: AssignmentStatus;
  rejectionReason?: string | null;
};

export type Wallet = {
  child: ChildProfile;
  monthKey: string;
  balanceCents: number;
  projectedPaymentCents: number;
  statementStatus: StatementStatus | 'OPEN';
  completed: number;
  pending: number;
  rejected: number;
  goalProgress: number;
  transactions: RewardTransaction[];
};

export type RewardTransaction = {
  id: string;
  amountCents: number;
  type: string;
  description: string;
  occurredAt: string;
  assignment?: TaskAssignment | null;
};

export type RankingItem = {
  rank: number;
  childId: string;
  name: string;
  balanceCents: number;
};

export type Statement = {
  id: string;
  childId: string;
  child: ChildProfile;
  monthKey: string;
  status: StatementStatus;
  totalApprovedCents: number;
  frozenAt?: string | null;
  paidAt?: string | null;
  paymentRecord?: PaymentRecord | null;
};

export type PaymentRecord = {
  id: string;
  amountCents: number;
  method?: string | null;
  notes?: string | null;
  paidAt: string;
};
