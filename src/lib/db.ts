import Dexie, { type Table } from 'dexie';
import { Expense, Category, CATEGORIES } from '../app/types';

// Define the database schema
class ExpenseDatabase extends Dexie {
  expenses!: Table<Expense>;
  
  constructor() {
    super('expenseTrackerDB');
    
    // Define the schema
    this.version(1).stores({
      expenses: 'id, category, date, createdAt, updatedAt',
    });
  }
}

// Create a singleton instance of the database
const db = new ExpenseDatabase();

// Initialize the database
export async function initDB() {
  return db;
}

// Expense CRUD operations
export const expenseQueries = {
  async createExpense(expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) {
    const now = new Date().toISOString();
    const id = crypto.randomUUID();
    const newExpense: Expense = {
      ...expense,
      id,
      createdAt: now,
      updatedAt: now,
      notes: expense.notes || undefined
    };
    
    await db.expenses.add(newExpense);
    return newExpense;
  },

  async getExpense(id: string) {
    return db.expenses.get(id);
  },

  async updateExpense(id: string, updates: Partial<Omit<Expense, 'id'>>) {
    const now = new Date().toISOString();
    const updateData = {
      ...updates,
      updatedAt: now
    };
    
    await db.expenses.update(id, updateData);
    return this.getExpense(id);
  },

  async deleteExpense(id: string) {
    await db.expenses.delete(id);
    return true;
  },

  async getExpenses(filters: any = {}) {
    let collection = db.expenses.toCollection();
    
    // Apply filters
    if (filters.category) {
      collection = collection.filter(expense => expense.category === filters.category);
    }
    
    if (filters.startDate) {
      collection = collection.filter(expense => 
        new Date(expense.date) >= new Date(filters.startDate)
      );
    }
    
    if (filters.endDate) {
      collection = collection.filter(expense => 
        new Date(expense.date) <= new Date(filters.endDate)
      );
    }
    
    if (filters.search) {
      const searchTerm = filters.search.toLowerCase();
      collection = collection.filter(expense => {
        const notes = expense.notes?.toLowerCase() || '';
        const category = expense.category.toLowerCase();
        return notes.includes(searchTerm) || category.includes(searchTerm);
      });
    }
    
    // Get all expenses and sort by date descending
    const expenses = await collection.toArray();
    return expenses.sort((a, b) => 
      new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  },

  async getCategorySpending(filters: any = {}) {
    const expenses = await this.getExpenses(filters);
    
    // Group by category and calculate totals
    const categoryMap = new Map<string, { total: number; count: number }>();
    
    expenses.forEach(expense => {
      const existing = categoryMap.get(expense.category) || { total: 0, count: 0 };
      categoryMap.set(expense.category, {
        total: existing.total + expense.amount,
        count: existing.count + 1
      });
    });
    
    // Convert to array and sort by total descending
    return Array.from(categoryMap.entries())
      .map(([category, { total, count }]) => ({
        category,
        total,
        count
      }))
      .sort((a, b) => b.total - a.total);
  }
};

// Initialize and export the database
export async function getDB() {
  return db;
}
