import { Request, Response } from 'express';
import { ExpenseModel } from '../models/expense';
import db from '../config/database';
import { z } from 'zod';

const expenseModel = new ExpenseModel(db);

// Validation schemas
const createExpenseSchema = z.object({
  amount: z.number().positive('Amount must be a positive number'),
  category: z.string().min(1, 'Category is required'),
  date: z.string().or(z.date()).transform(val => new Date(val).toISOString()),
  notes: z.string().optional(),
});

const updateExpenseSchema = z.object({
  amount: z.number().positive('Amount must be a positive number').optional(),
  category: z.string().min(1, 'Category is required').optional(),
  date: z.string().or(z.date()).transform(val => new Date(val).toISOString()).optional(),
  notes: z.string().optional(),
}).partial();

// Utility function for handling errors
const handleError = (error: unknown, res: Response, defaultMessage: string) => {
  console.error(defaultMessage, error);
  
  if (error instanceof z.ZodError) {
    return res.status(400).json({
      error: 'Validation Error',
      details: error.errors.map(err => ({
        path: err.path.join('.'),
        message: err.message
      }))
    });
  }
  
  const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
  res.status(500).json({ 
    error: defaultMessage,
    details: process.env.NODE_ENV === 'development' ? errorMessage : undefined
  });
};

/**
 * Get all expenses with optional filtering
 */
export const getExpenses = async (req: Request, res: Response) => {
  try {
    const { category, startDate, endDate } = req.query;
    
    const expenses = await expenseModel.findAll({
      category: category?.toString(),
      startDate: startDate?.toString(),
      endDate: endDate?.toString(),
    });
    
    res.json(expenses);
  } catch (error) {
    handleError(error, res, 'Failed to fetch expenses');
  }
};

/**
 * Get a single expense by ID
 */
export const getExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Expense ID is required' });
    }
    
    const expense = await expenseModel.findById(id);
    
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json(expense);
  } catch (error) {
    handleError(error, res, 'Failed to fetch expense');
  }
};

/**
 * Create a new expense
 */
export const createExpense = async (req: Request, res: Response) => {
  try {
    const validation = createExpenseSchema.safeParse({
      ...req.body,
      amount: parseFloat(req.body.amount)
    });
    
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation Error',
        details: validation.error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message
        }))
      });
    }
    
    const newExpense = await expenseModel.create(validation.data);
    res.status(201).json(newExpense);
  } catch (error) {
    handleError(error, res, 'Failed to create expense');
  }
};

/**
 * Update an existing expense
 */
export const updateExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Expense ID is required' });
    }
    
    // Convert amount to number if it exists
    const updates = { ...req.body };
    if (updates.amount) {
      updates.amount = parseFloat(updates.amount);
    }
    
    const validation = updateExpenseSchema.safeParse(updates);
    
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation Error',
        details: validation.error.errors.map(err => ({
          path: err.path.join('.'),
          message: err.message
        }))
      });
    }
    
    const updatedExpense = await expenseModel.update(id, validation.data);
    
    if (!updatedExpense) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.json(updatedExpense);
  } catch (error) {
    handleError(error, res, 'Failed to update expense');
  }
};

/**
 * Delete an expense
 */
export const deleteExpense = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    if (!id) {
      return res.status(400).json({ error: 'Expense ID is required' });
    }
    
    const success = await expenseModel.delete(id);
    
    if (!success) {
      return res.status(404).json({ error: 'Expense not found' });
    }
    
    res.status(204).send();
  } catch (error) {
    handleError(error, res, 'Failed to delete expense');
  }
};

/**
 * Get spending by category
 */
export const getCategorySpending = async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    
    const spending = await expenseModel.getCategorySpending({
      startDate: startDate?.toString(),
      endDate: endDate?.toString(),
    });
    
    res.json(spending);
  } catch (error) {
    handleError(error, res, 'Failed to fetch category spending');
  }
};
