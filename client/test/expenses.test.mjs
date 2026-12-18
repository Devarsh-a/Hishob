import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeExpenses } from '../src/expenses.js';

test('EMI contributes once to spending and its category, excluding income', () => {
    const summary = summarizeExpenses([
        { type: 'Income', category: 'Salary', amount: 1000 },
        { type: 'Expense', category: 'Food', amount: 30 },
        { type: 'Expense', category: 'Products', amount: 20 },
        { type: 'EMI', category: 'Products', amount: '100' },
    ]);
    assert.deepEqual(summary, {
        total: 150, emi: 100, count: 3,
        categories: [['Products', 120], ['Food', 30]],
    });
});

test('income-only filters leave the expense dashboard empty', () => {
    assert.deepEqual(summarizeExpenses([{ type: 'Income', amount: 500 }]), {
        total: 0, emi: 0, count: 0, categories: [],
    });
});
