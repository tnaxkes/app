export interface GoalData {
  id: string;
  text: string;
  progressPercent: number;
  notes?: string;
  completed?: boolean;
}

export interface DayGoals {
  goals: GoalData[];
}
