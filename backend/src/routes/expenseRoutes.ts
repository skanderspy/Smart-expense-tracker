import { Router } from 'express';
import * as expenseController from '../controllers/expenseController';

const router = Router();

// GET /api/expenses - Get all expenses
router.get('/', expenseController.getExpenses);

// POST /api/expenses - Create a new expense
router.post('/', expenseController.createExpense);

// GET /api/expenses/categories - Get spending by category
router.get('/categories', expenseController.getCategorySpending);

// GET /api/expenses/:id - Get a single expense
router.get('/:id', expenseController.getExpense);

// PUT /api/expenses/:id - Update an expense
router.put('/:id', expenseController.updateExpense);

// DELETE /api/expenses/:id - Delete an expense
router.delete('/:id', expenseController.deleteExpense);

export default router;
