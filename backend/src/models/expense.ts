import { Knex } from 'knex';

export interface Expense {
  id: string;
  amount: number;
  category: string;
  date: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export class ExpenseModel {
  constructor(private db: Knex) {}

  async create(expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>): Promise<Expense> {
    const now = new Date().toISOString();
    const [newExpense] = await this.db('expenses')
      .insert({
        ...expense,
        created_at: now,
        updated_at: now,
      })
      .returning('*');
    
    return this.mapToExpense(newExpense);
  }

  async update(id: string, updates: Partial<Expense>): Promise<Expense | null> {
    const [updatedExpense] = await this.db('expenses')
      .where({ id })
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .returning('*');
    
    return updatedExpense ? this.mapToExpense(updatedExpense) : null;
  }

  async delete(id: string): Promise<boolean> {
    const count = await this.db('expenses').where({ id }).del();
    return count > 0;
  }

  async findById(id: string): Promise<Expense | null> {
    const expense = await this.db('expenses').where({ id }).first();
    return expense ? this.mapToExpense(expense) : null;
  }

  async findAll(filters: any = {}): Promise<Expense[]> {
    let query = this.db('expenses').select('*');

    if (filters.category) {
      query = query.where('category', filters.category);
    }

    if (filters.startDate) {
      query = query.where('date', '>=', filters.startDate);
    }

    if (filters.endDate) {
      query = query.where('date', '<=', filters.endDate);
    }

    const expenses = await query.orderBy('date', 'desc');
    return expenses.map(this.mapToExpense);
  }

  async getCategorySpending(filters: any = {}): Promise<Array<{ category: string; total: number; count: number }>> {
    const result = await this.db('expenses')
      .select('category')
      .sum('amount as total')
      .count('* as count')
      .groupBy('category')
      .where((builder) => {
        if (filters.startDate) {
          builder.where('date', '>=', filters.startDate);
        }
        if (filters.endDate) {
          builder.where('date', '<=', filters.endDate);
        }
      })
      .then(rows => 
        rows.map(row => ({
          category: String(row.category),
          total: parseFloat(String(row.total)) || 0,
          count: parseInt(String(row.count)) || 0
        }))
      );

    return result;
  }

  private mapToExpense(dbExpense: any): Expense {
    return {
      id: dbExpense.id,
      amount: parseFloat(dbExpense.amount),
      category: dbExpense.category,
      date: dbExpense.date,
      notes: dbExpense.notes,
      createdAt: dbExpense.created_at,
      updatedAt: dbExpense.updated_at,
    };
  }
}
