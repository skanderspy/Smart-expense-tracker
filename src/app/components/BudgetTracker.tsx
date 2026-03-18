import React, { useMemo } from 'react';
import { Target, AlertCircle } from 'lucide-react';
import { Expense, Category, CATEGORIES, CATEGORY_COLORS } from '../types';

interface BudgetTrackerProps {
  expenses: Expense[];
}

// Budget set to ₹5,000 for each category
const MOCK_BUDGETS: Record<string, number> = {
  'Food & Dining': 5000,
  'Transportation': 5000,
  'Entertainment': 5000,
  'Shopping': 5000,
  'Utilities': 5000,
  'Health': 5000,
  'Travel': 5000,
  'Other': 5000
};

export function BudgetTracker({ expenses }: BudgetTrackerProps) {
  const currentMonthExpenses = useMemo(() => {
    const now = new Date();
    return expenses.filter(exp => {
      const date = new Date(exp.date);
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    });
  }, [expenses]);

  const budgetStats = useMemo(() => {
    return CATEGORIES.map(category => {
      const spent = currentMonthExpenses
        .filter(exp => exp.category === category)
        .reduce((sum, exp) => sum + exp.amount, 0);
      const budget = MOCK_BUDGETS[category] || 0;
      const percentage = budget > 0 ? (spent / budget) * 100 : 0;
      
      return {
        category,
        spent,
        budget,
        percentage: Math.min(percentage, 100),
        rawPercentage: percentage,
        color: CATEGORY_COLORS[category]
      };
    }).filter(b => b.budget > 0).sort((a, b) => b.rawPercentage - a.rawPercentage);
  }, [currentMonthExpenses]);

  return (
    <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 mt-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <Target className="text-indigo-600" size={20} />
          <h3 className="text-xl font-bold text-slate-900">Monthly Budgets</h3>
        </div>
        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{new Date().toLocaleString('default', { month: 'long' })}</span>
      </div>

      <div className="space-y-6">
        {budgetStats.map(stat => (
          <div key={stat.category} className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="font-semibold text-slate-700">{stat.category}</span>
              <span className="font-bold text-slate-900">
                ₹{stat.spent.toLocaleString('en-IN')} <span className="text-slate-400 font-medium">/ ₹{stat.budget.toLocaleString('en-IN')}</span>
              </span>
            </div>
            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
              <div 
                className="h-full transition-all duration-1000 ease-out rounded-full"
                style={{ 
                  width: `${stat.percentage}%`, 
                  backgroundColor: stat.rawPercentage > 90 ? '#ef4444' : stat.color 
                }}
              />
            </div>
            {stat.rawPercentage > 90 && (
              <div className="flex items-center gap-1.5 text-[11px] font-bold text-red-500 animate-pulse">
                <AlertCircle size={12} />
                <span>{stat.rawPercentage > 100 ? 'Budget exceeded!' : 'Approaching limit'}</span>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
