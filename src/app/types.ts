export type Category = 
  | 'Food & Dining' 
  | 'Transportation' 
  | 'Entertainment' 
  | 'Shopping' 
  | 'Utilities' 
  | 'Health' 
  | 'Travel' 
  | 'Other';

export interface Expense {
  id: string;
  amount: number;
  category: Category;
  date: string; // ISO string
  notes?: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
}

export interface Budget {
  category: Category;
  limit: number;
}

export const CATEGORIES: Category[] = [
  'Food & Dining',
  'Transportation',
  'Entertainment',
  'Shopping',
  'Utilities',
  'Health',
  'Travel',
  'Other'
];

export const CATEGORY_COLORS: Record<Category, string> = {
  'Food & Dining': '#3b82f6',    // blue-500
  'Transportation': '#10b981',   // emerald-500
  'Entertainment': '#8b5cf6',    // violet-500
  'Shopping': '#ec4899',         // pink-500
  'Utilities': '#f59e0b',        // amber-500
  'Health': '#ef4444',           // red-500
  'Travel': '#14b8a6',           // teal-500
  'Other': '#6b7280'             // gray-500
};
