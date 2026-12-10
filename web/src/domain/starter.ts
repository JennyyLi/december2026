// Starter fields for a new account (FR-010). Mirrors supabase/migrations/*_triggers.sql.
import type { FieldType } from './types';

export interface StarterField {
  label: string;
  type: FieldType;
  options?: string[];
}

export const STARTER_FIELDS: StarterField[] = [
  { label: 'Walked 5,000 steps', type: 'yes_no' },
  { label: 'Slept 8 hours', type: 'yes_no' },
  { label: 'Read the Bible', type: 'yes_no' },
  {
    label: 'Supplements taken',
    type: 'multi_choice',
    options: ['Vitamin D', 'Omega-3', 'Magnesium'],
  },
  { label: 'Mood', type: 'single_choice', options: ['Great', 'Good', 'Okay', 'Low'] },
  { label: 'One thing I am grateful for', type: 'free_text' },
];
