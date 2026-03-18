import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiQueries } from '../lib/apiQueries';
import { Expense } from '../app/types';

interface DatabaseContextType {
  db: any;
  expenses: Expense[];
  loading: boolean;
  error: Error | null;
  addExpense: (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Expense>;
  updateExpense: (id: string, updates: Partial<Expense>) => Promise<Expense | undefined>;
  deleteExpense: (id: string) => Promise<boolean>;
  refreshExpenses: (filters?: any) => Promise<void>;
  getCategorySpending: (filters?: any) => Promise<Array<{ category: string; total: number; count: number }>>;
}

const DatabaseContext = createContext<DatabaseContextType | undefined>(undefined);

export function DatabaseProvider({ children }: { children: React.ReactNode }) {
  const [db, setDb] = useState<any>(null);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    async function init() {
      try {
        await apiQueries.checkHealth(); // Check API connectivity
        await refreshExpenses();
      } catch (err) {
        setError(err as Error);
        console.error('API initialization error:', err);
      } finally {
        setLoading(false);
      }
    }

    init();
  }, []);

  const refreshExpenses = useCallback(async (filters = {}) => {
    try {
      setLoading(true);
      const data = await apiQueries.getExpenses(filters);
      setExpenses(data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  const getCategorySpending = async (filters: any = {}) => {
    try {
      return await apiQueries.getCategorySpending(filters);
    } catch (err) {
      setError(err as Error);
      return [];
    }
  };

  const addExpense = async (expense: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      const newExpense = await apiQueries.createExpense(expense);
      setExpenses(prev => [...prev, newExpense]);
      return newExpense;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const updateExpense = async (id: string, updates: Partial<Expense>) => {
    try {
      const updatedExpense = await apiQueries.updateExpense(id, updates);
      setExpenses(prev => 
        prev.map(exp => exp.id === id ? { ...exp, ...updatedExpense } : exp)
      );
      return updatedExpense;
    } catch (err) {
      setError(err as Error);
      throw err;
    }
  };

  const deleteExpense = async (id: string) => {
    try {
      const success = await apiQueries.deleteExpense(id);
      if (success) {
        setExpenses(prev => prev.filter(exp => exp.id !== id));
      }
      return success;
    } catch (err) {
      setError(err as Error);
      return false;
    }
  };

  return (
    <DatabaseContext.Provider
      value={{
        db,
        expenses,
        loading,
        error,
        addExpense,
        updateExpense,
        deleteExpense,
        refreshExpenses,
        getCategorySpending,
      }}
    >
      {children}
    </DatabaseContext.Provider>
  );
}

export function useDatabase() {
  const context = useContext(DatabaseContext);
  if (context === undefined) {
    throw new Error('useDatabase must be used within a DatabaseProvider');
  }
  return context;
}
