import React, { useState, useEffect, useCallback } from 'react';
import { Plus, Wallet, LayoutDashboard, Receipt, Settings, Menu, X, Sparkles } from 'lucide-react';
import { Toaster, toast } from 'sonner';
import { Expense, Category } from './types';
import { Dashboard } from './components/Dashboard';
import { ExpenseList } from './components/ExpenseList';
import { ExpenseForm } from './components/ExpenseForm';
import { DatabaseProvider, useDatabase } from '../contexts/DatabaseContext';

function App() {
  return (
    <DatabaseProvider>
      <Toaster position="top-right" richColors />
      <AppContent />
    </DatabaseProvider>
  );
}

function AppContent() {
  const { 
    expenses, 
    loading, 
    error,
    addExpense, 
    updateExpense, 
    deleteExpense,
    refreshExpenses,
    getCategorySpending
  } = useDatabase();
  
  const [activeTab, setActiveTab] = useState<'dashboard' | 'expenses'>('dashboard');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | undefined>();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [filters, setFilters] = useState<{searchTerm?: string; category?: string; dateRange?: string}>({});
  const [spendingInsight, setSpendingInsight] = useState<string | null>(null);

  // Analyze spending patterns and update insights
  const analyzeSpending = useCallback(async () => {
    // Handle empty state
    if (expenses.length === 0) {
      setSpendingInsight('Track your expenses to get started!');
      return;
    }

    try {
      const oneWeekAgo = new Date();
      oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
      
      // Debounce the API calls
      const [lastWeekSpending, previousWeekSpending] = await Promise.all([
        getCategorySpending({
          dateFrom: oneWeekAgo.toISOString()
        }),
        getCategorySpending({
          dateFrom: new Date(oneWeekAgo.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString(),
          dateTo: oneWeekAgo.toISOString()
        })
      ]);

      // Find categories with significant changes (only if we have data)
      const insights: string[] = [];
      
      if (lastWeekSpending.length > 0) {
        for (const current of lastWeekSpending) {
          const previous = previousWeekSpending.find(cat => cat.category === current.category);
          
          if (previous && previous.total > 0) {
            const change = ((current.total - previous.total) / previous.total) * 100;
            
            if (Math.abs(change) >= 10) { // Only show changes of 10% or more
              const direction = change > 0 ? 'more' : 'less';
              const absChange = Math.abs(Math.round(change));
              insights.push(`You spent ${absChange}% ${direction} on ${current.category} this week.`);
            }
          } else if (current.total > 0) {
            // New spending category
            insights.push(`You've started spending on ${current.category} this week.`);
          }
        }
      }
      
      // If no significant changes, show a general insight
      if (insights.length === 0) {
        const totalThisWeek = lastWeekSpending.reduce((sum, cat) => sum + cat.total, 0);
        const totalLastWeek = previousWeekSpending.reduce((sum, cat) => sum + cat.total, 0);
        
        if (totalThisWeek === 0 && totalLastWeek === 0) {
          insights.push('Add your first expense to get started!');
        } else if (totalLastWeek > 0) {
          const change = ((totalThisWeek - totalLastWeek) / totalLastWeek) * 100;
          const direction = change >= 0 ? 'more' : 'less';
          const absChange = Math.abs(Math.round(change));
          insights.push(`Your overall spending is ${absChange}% ${direction} than last week.`);
        } else if (totalThisWeek > 0) {
          insights.push('You\'ve started tracking your expenses this week!');
        }
      }
      
      // Only update state if the insight has actually changed
      setSpendingInsight(prev => insights[0] || 'Track more expenses to see personalized insights.');
    } catch (error) {
      console.error('Error analyzing spending:', error);
      // Only update if we don't already have an error message
      setSpendingInsight(prev => prev || 'Unable to generate insights at this time.');
    }
  }, [expenses.length, getCategorySpending]);

  // Memoize getCategorySpending to prevent unnecessary recreations
  const memoizedGetCategorySpending = useCallback(getCategorySpending, []);

  // Refresh expenses and insights when filters change
  useEffect(() => {
    let isMounted = true;
    
    const loadData = async () => {
      try {
        await refreshExpenses(filters);
        if (isMounted) {
          await analyzeSpending();
        }
      } catch (err) {
        console.error('Failed to load data:', err);
      }
    };
    
    // Add a small debounce to prevent rapid updates
    const timer = setTimeout(() => {
      loadData();
    }, 300);
    
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [filters, refreshExpenses]);

  // Handle database errors
  useEffect(() => {
    if (error) {
      toast.error(`Error: ${error.message}`);
    }
  }, [error]);

  const handleAddExpense = async (data: Omit<Expense, 'id' | 'createdAt' | 'updatedAt'>) => {
    try {
      await addExpense({
        ...data,
        amount: Number(data.amount) // Ensure amount is a number
      });
      toast.success('Expense added successfully');
      setIsFormOpen(false);
      toast.success('Expense added successfully');
      setIsFormOpen(false);
      await refreshExpenses(filters);
    } catch (error) {
      toast.error('Failed to add expense');
      console.error(error);
    }
  };

  const handleUpdateExpense = async (id: string, data: Partial<Expense>) => {
    try {
      await updateExpense(id, {
        ...data,
        amount: data.amount ? Number(data.amount) : undefined
      });
      toast.success('Expense updated successfully');
      setEditingExpense(undefined);
      setIsFormOpen(false);
      await refreshExpenses(filters);
    } catch (error) {
      toast.error('Failed to update expense');
      console.error(error);
    }
  };

  const handleDeleteExpense = async (id: string) => {
    if (window.confirm('Are you sure you want to delete this expense?')) {
      try {
        const success = await deleteExpense(id);
        if (success) {
          toast.success('Expense deleted successfully');
        }
      } catch (err) {
        toast.error('Failed to delete expense');
      }
    }
  };

  
  const handleResetFilters = () => {
    setFilters({});
  };

  const handleEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setIsFormOpen(true);
  };

  const handleApplyFilters = (newFilters: { category?: string; dateRange?: string }) => {
    setFilters(prev => ({
      ...prev,
      ...newFilters
    }));
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto"></div>
          <p className="mt-4 text-slate-700">Loading your expenses...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-900">
      <Toaster position="top-right" />
      
      {/* Navigation Sidebar */}
      <aside className={`fixed top-0 left-0 h-full w-64 bg-white border-r border-slate-100 z-40 transition-transform lg:translate-x-0 ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="p-6 flex flex-col h-full bg-gradient-to-b from-indigo-50/50 via-white to-white">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-600 to-violet-700 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-100 ring-4 ring-white">
              <Wallet size={26} />
            </div>
            <h1 className="text-2xl font-black tracking-tighter text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-violet-800">SpendWise</h1>
          </div>

          <nav className="space-y-3 flex-1">
            <button 
              onClick={() => { setActiveTab('dashboard'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold group ${activeTab === 'dashboard' ? 'bg-white text-indigo-600 shadow-xl shadow-indigo-100/50 ring-1 ring-slate-100' : 'text-slate-500 hover:bg-white hover:shadow-lg hover:shadow-slate-100 hover:text-indigo-500'}`}
            >
              <LayoutDashboard size={22} className={`transition-colors ${activeTab === 'dashboard' ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-500'}`} />
              Dashboard
            </button>
            <button 
              onClick={() => { setActiveTab('expenses'); setIsMobileMenuOpen(false); }}
              className={`w-full flex items-center gap-4 px-5 py-4 rounded-2xl transition-all font-bold group ${activeTab === 'expenses' ? 'bg-white text-indigo-600 shadow-xl shadow-indigo-100/50 ring-1 ring-slate-100' : 'text-slate-500 hover:bg-white hover:shadow-lg hover:shadow-slate-100 hover:text-indigo-500'}`}
            >
              <Receipt size={22} className={`transition-colors ${activeTab === 'expenses' ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-500'}`} />
              Expenses
            </button>
          </nav>

          <div className="pt-8 border-t border-slate-100 mt-auto">
             <div className="bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-800 p-5 rounded-[2rem] text-white shadow-2xl shadow-indigo-200 relative overflow-hidden group">
                <div className="absolute -right-6 -top-6 w-24 h-24 bg-white/10 rounded-full blur-3xl group-hover:scale-150 transition-transform duration-1000" />
                <div className="flex items-center gap-2 mb-3 relative z-10">
                  <div className="p-1.5 bg-white/20 rounded-lg">
                    <Sparkles size={14} className="text-indigo-100" />
                  </div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-indigo-100">Smart Insight</span>
                </div>
                <p className="text-xs leading-relaxed font-semibold relative z-10">
                  {spendingInsight || 'Analyzing your spending patterns...'}
                </p>
             </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className={`lg:pl-64 min-h-screen transition-all`}>
        {/* Header */}
        <header className="sticky top-0 bg-white/80 backdrop-blur-md border-b border-slate-100 z-30 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="lg:hidden p-2 hover:bg-slate-100 rounded-lg text-slate-600"
            >
              {isMobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <h2 className="text-lg font-bold text-slate-800 capitalize">
              {activeTab === 'dashboard' ? 'Overview' : 'My Expenses'}
            </h2>
          </div>

          <div className="flex items-center gap-3">
            <button 
              onClick={() => { setEditingExpense(undefined); setIsFormOpen(true); }}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl flex items-center gap-2 font-bold shadow-lg shadow-indigo-100 transition-all active:scale-[0.98]"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Add Expense</span>
            </button>
          </div>
        </header>

        {/* Dynamic Content */}
        <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8">
          {activeTab === 'dashboard' ? (
            <Dashboard 
              expenses={expenses}
              onAddExpenseClick={() => {
                setEditingExpense(undefined);
                setIsFormOpen(true);
              }}
              onApplyFilters={handleApplyFilters}
              onResetFilters={handleResetFilters}
            />
          ) : (
            <ExpenseList 
              expenses={expenses} 
              onEdit={handleEditExpense}
              onDelete={handleDeleteExpense}
              onApplyFilters={handleApplyFilters}
              onResetFilters={handleResetFilters}
            />
          )}
        </div>
      </main>

      {/* Expense Form Modal */}
      {isFormOpen && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg w-full max-w-md p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-medium">
                {editingExpense ? 'Edit Expense' : 'Add New Expense'}
              </h3>
              <button 
                onClick={() => {
                  setIsFormOpen(false);
                  setEditingExpense(undefined);
                }}
                className="text-gray-400 hover:text-gray-500"
              >
                <X size={20} />
              </button>
            </div>
            <ExpenseForm 
              onSubmit={async (data) => {
                if (editingExpense) {
                  await handleUpdateExpense(editingExpense.id, data);
                } else {
                  await handleAddExpense(data);
                }
              }}
              onCancel={() => {
                setIsFormOpen(false);
                setEditingExpense(undefined);
              }}
              initialData={editingExpense}
            />
          </div>
        </div>
      )}

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div 
          className="fixed inset-0 bg-slate-900/20 backdrop-blur-sm z-35 lg:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}
    </div>
  );
}

export default App;
