/**
 * API Query Functions
 * Replace Dexie queries with backend API calls
 */

import { apiClient } from './api';
import { Expense } from '../app/types';

export interface ExpenseFilters {
  category?: string;
  startDate?: string;
  endDate?: string;
  search?: string;
}

export interface CategorySpending {
  category: string;
  total: number;
  count: number;
}

export const apiQueries = {
  /**
   * Create a new expense
   */
  async createExpense(
    expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>
  ): Promise<Expense> {
    return apiClient.post<Expense>('/expenses', expense);
  },

  /**
   * Get a single expense by ID
   */
  async getExpense(id: string): Promise<Expense | undefined> {
    try {
      return await apiClient.get<Expense>(`/expenses/${id}`);
    } catch (error) {
      console.error('Failed to get expense:', error);
      return undefined;
    }
  },

  /**
   * Update an existing expense
   */
  async updateExpense(
    id: string,
    updates: Partial<Omit<Expense, 'id'>>
  ): Promise<Expense | undefined> {
    try {
      return await apiClient.put<Expense>(`/expenses/${id}`, updates);
    } catch (error) {
      console.error('Failed to update expense:', error);
      return undefined;
    }
  },

  /**
   * Delete an expense
   */
  async deleteExpense(id: string): Promise<boolean> {
    try {
      await apiClient.delete(`/expenses/${id}`);
      return true;
    } catch (error) {
      console.error('Failed to delete expense:', error);
      return false;
    }
  },

  /**
   * Get all expenses with optional filters
   */
  async getExpenses(filters: ExpenseFilters = {}): Promise<Expense[]> {
    try {
      const params: Record<string, string> = {};
      
      if (filters.category) {
        params.category = filters.category;
      }
      if (filters.startDate) {
        params.startDate = filters.startDate;
      }
      if (filters.endDate) {
        params.endDate = filters.endDate;
      }
      
      const expenses = await apiClient.get<Expense[]>('/expenses', params);
      
      // Apply client-side search filter if provided
      if (filters.search) {
        const searchTerm = filters.search.toLowerCase();
        return expenses.filter(expense => {
          const notes = expense.notes?.toLowerCase() || '';
          const category = expense.category.toLowerCase();
          return notes.includes(searchTerm) || category.includes(searchTerm);
        });
      }
      
      return expenses;
    } catch (error) {
      console.error('Failed to get expenses:', error);
      return [];
    }
  },

  /**
   * Get spending grouped by category
   */
  async getCategorySpending(
    filters: Pick<ExpenseFilters, 'startDate' | 'endDate'> = {}
  ): Promise<CategorySpending[]> {
    try {
      const params: Record<string, string> = {};
      
      if (filters.startDate) {
        params.startDate = filters.startDate;
      }
      if (filters.endDate) {
        params.endDate = filters.endDate;
      }
      
      return await apiClient.get<CategorySpending[]>('/expenses/categories', params);
    } catch (error) {
      console.error('Failed to get category spending:', error);
      return [];
    }
  },

  /**
   * Health check for API connectivity
   */
  async checkHealth(): Promise<boolean> {
    try {
      const health = await apiClient.healthCheck();
      return health.status === 'ok' && health.database === 'connected';
    } catch (error) {
      console.error('Health check failed:', error);
      return false;
    }
  },
};
