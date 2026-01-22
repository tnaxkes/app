import { z } from 'zod';
import { insertTaskSchema, insertExerciseSchema, insertSummarySchema, tasks, exercises, summaries } from './schema';

export const api = {
  tasks: {
    list: {
      method: 'GET' as const,
      path: '/api/tasks',
      responses: {
        200: z.array(z.custom<typeof tasks.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/tasks',
      input: insertTaskSchema,
      responses: {
        201: z.custom<typeof tasks.$inferSelect>(),
      },
    },
    update: {
      method: 'PATCH' as const,
      path: '/api/tasks/:id',
      input: insertTaskSchema.partial(),
      responses: {
        200: z.custom<typeof tasks.$inferSelect>(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/tasks/:id',
      responses: {
        204: z.void(),
      },
    },
  },
  exercises: {
    list: {
      method: 'GET' as const,
      path: '/api/exercises',
      responses: {
        200: z.array(z.custom<typeof exercises.$inferSelect>()),
      },
    },
    create: {
      method: 'POST' as const,
      path: '/api/exercises',
      input: insertExerciseSchema,
      responses: {
        201: z.custom<typeof exercises.$inferSelect>(),
      },
    },
    delete: {
      method: 'DELETE' as const,
      path: '/api/exercises/:id',
      responses: {
        204: z.void(),
      },
    },
  },
  summaries: {
    get: {
      method: 'GET' as const,
      path: '/api/summaries/:date',
      responses: {
        200: z.custom<typeof summaries.$inferSelect>(),
      },
    },
    save: {
      method: 'POST' as const,
      path: '/api/summaries',
      input: insertSummarySchema,
      responses: {
        200: z.custom<typeof summaries.$inferSelect>(),
      },
    },
  },
};
