import React, { useMemo } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell,
  LineChart,
  Line,
  Legend
} from 'recharts';
import { format, subMonths, startOfMonth, endOfMonth, isWithinInterval, parseISO, eachDayOfInterval, startOfWeek, endOfWeek } from 'date-fns';
import { Expense, CATEGORY_COLORS, CATEGORIES } from '../types';

import { BudgetTracker } from './BudgetTracker';

interface DashboardProps {
  expenses: Expense[];
  onAddExpenseClick: () => void;
  onApplyFilters: (filters: any) => void;
  onResetFilters: () => void;
}

export function Dashboard({ expenses }: DashboardProps) {
  // ... rest of the code
  // 1. Monthly Trends (Last 6 months)
  const monthlyTrends = useMemo(() => {
    const months = Array.from({ length: 6 }).map((_, i) => {
      const date = subMonths(new Date(), i);
      return {
        month: format(date, 'MMM'),
        fullName: format(date, 'MMMM yyyy'),
        start: startOfMonth(date),
        end: endOfMonth(date),
        total: 0
      };
    }).reverse();

    expenses.forEach(exp => {
      const expDate = parseISO(exp.date);
      months.forEach(m => {
        if (isWithinInterval(expDate, { start: m.start, end: m.end })) {
          m.total += exp.amount;
        }
      });
    });

    return months;
  }, [expenses]);

  // 2. Category Breakdown
  const categoryData = useMemo(() => {
    const breakdown: Record<string, number> = {};
    expenses.forEach(exp => {
      breakdown[exp.category] = (breakdown[exp.category] || 0) + exp.amount;
    });

    return Object.entries(breakdown).map(([name, value]) => ({
      name,
      value
    })).sort((a, b) => b.value - a.value);
  }, [expenses]);

  // 3. Weekly Comparison (This Week vs Last Week)
  const weeklyData = useMemo(() => {
    const today = new Date();
    const currentWeekStart = startOfWeek(today);
    const currentWeekEnd = endOfWeek(today);
    const lastWeekStart = startOfWeek(subMonths(today, 0.25)); // Simplified for demo
    const lastWeekEnd = endOfWeek(subMonths(today, 0.25));

    const currentWeekDays = eachDayOfInterval({ start: currentWeekStart, end: currentWeekEnd });
    
    return currentWeekDays.map(day => {
      const dayName = format(day, 'EEE');
      const dayTotal = expenses
        .filter(exp => format(parseISO(exp.date), 'yyyy-MM-dd') === format(day, 'yyyy-MM-dd'))
        .reduce((sum, exp) => sum + exp.amount, 0);
      
      return {
        name: dayName,
        amount: dayTotal
      };
    });
  }, [expenses]);

  // Calculate total spent for current and previous month
  const { currentMonthTotal, previousMonthTotal } = useMemo(() => {
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
    const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;

    let currentTotal = 0;
    let previousTotal = 0;

    expenses.forEach(expense => {
      const expenseDate = new Date(expense.date);
      const expenseMonth = expenseDate.getMonth();
      const expenseYear = expenseDate.getFullYear();
      
      if (expenseMonth === currentMonth && expenseYear === currentYear) {
        currentTotal += expense.amount;
      } else if (expenseMonth === prevMonth && expenseYear === prevYear) {
        previousTotal += expense.amount;
      }
    });

    return { currentMonthTotal: currentTotal, previousMonthTotal: previousTotal };
  }, [expenses]);

  const totalSpent = useMemo(() => currentMonthTotal, [currentMonthTotal]);
  const avgExpense = useMemo(() => expenses.length ? totalSpent / expenses.length : 0, [expenses, totalSpent]);
  
  // Calculate percentage change from previous month
  const percentageChange = useMemo(() => {
    if (previousMonthTotal === 0) {
      return totalSpent > 0 ? 100 : 0; // If no spending last month, show 100% if there's spending this month
    }
    return ((totalSpent - previousMonthTotal) / previousMonthTotal) * 100;
  }, [totalSpent, previousMonthTotal]);
  
  // Inverted logic: green for decrease, red for increase
  const isSpendingReduced = percentageChange <= 0;

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-4">
      {/* Summary Cards */}
      <div className="lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Total Spent</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">₹{totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
          {previousMonthTotal > 0 ? (
            <p className={`text-xs mt-2 ${isSpendingReduced ? 'text-green-600' : 'text-red-600'}`}>
              {isSpendingReduced ? '↓' : '↑'} {Math.abs(Math.round(percentageChange))}% from last month
            </p>
          ) : (
            <p className="text-xs text-slate-400 mt-2">No data for last month</p>
          )}
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Avg. Per Transaction</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">₹{avgExpense.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</h3>
          <p className="text-xs text-slate-400 mt-2">Based on {expenses.length} expenses</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Highest Category</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{categoryData[0]?.name || 'N/A'}</h3>
          <p className="text-xs text-slate-400 mt-2">₹{categoryData[0]?.value.toLocaleString('en-IN') || 0} spent</p>
        </div>
        <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-sm font-medium text-slate-500">Transactions</p>
          <h3 className="text-2xl font-bold text-slate-900 mt-1">{expenses.length}</h3>
          <p className="text-xs text-blue-600 mt-2">Last 30 days</p>
        </div>
      </div>

      {/* Monthly Trends Chart */}
      <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-[400px]">
        <h4 className="text-lg font-semibold text-slate-900 mb-6">Spending Trends</h4>
        <ResponsiveContainer width="100%" height="85%">
          <BarChart data={monthlyTrends}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} tickFormatter={(value) => `₹${value}`} />
            <Tooltip 
              cursor={{ fill: '#f8fafc' }}
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
            />
            <Bar dataKey="total" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Category Breakdown Chart */}
      <div className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-[400px]">
        <h4 className="text-lg font-semibold text-slate-900 mb-6">Category Breakdown</h4>
        <ResponsiveContainer width="100%" height="70%">
          <PieChart>
            <Pie
              data={categoryData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
            >
              {categoryData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={CATEGORY_COLORS[entry.name as keyof typeof CATEGORY_COLORS] || '#6366f1'} />
              ))}
            </Pie>
            <Tooltip 
               contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
            />
          </PieChart>
        </ResponsiveContainer>
        <div className="mt-4 grid grid-cols-2 gap-2 max-h-[100px] overflow-y-auto">
          {categoryData.slice(0, 6).map((entry) => (
            <div key={entry.name} className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full" style={{ backgroundColor: CATEGORY_COLORS[entry.name as keyof typeof CATEGORY_COLORS] }} />
              <span className="text-xs text-slate-600 truncate">{entry.name}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Daily Spending Line Chart */}
      <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-100 shadow-sm h-[350px]">
        <h4 className="text-lg font-semibold text-slate-900 mb-6">Daily Spending (This Week)</h4>
        <ResponsiveContainer width="100%" height="80%">
          <LineChart data={weeklyData}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 12 }} />
            <Tooltip 
              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
            />
            <Line 
              type="monotone" 
              dataKey="amount" 
              stroke="#6366f1" 
              strokeWidth={3} 
              dot={{ fill: '#6366f1', strokeWidth: 2, r: 4, stroke: '#fff' }}
              activeDot={{ r: 6, strokeWidth: 0 }}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Budget Tracker */}
      <div className="lg:col-span-1 -mt-6">
        <BudgetTracker expenses={expenses} />
      </div>
    </div>
  );
}
