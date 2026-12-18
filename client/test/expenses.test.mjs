import test from 'node:test';
import assert from 'node:assert/strict';
import { summarizeCategories } from '../src/categories.js';

test('EMI contributes once to spending and its category, excluding income', () => {
    const summary = summarizeCategories([
        { type: 'Income', category: 'Salary', amount: 1000 },
        { type: 'Expense', category: 'Food', amount: 30 },
        { type: 'Expense', category: 'Products', amount: 20 },
        { type: 'Expense', category: 'EMI', amount: '100' },
    ], 'Expense');
    assert.deepEqual(summary, {
        total: 150, count: 3,
        categories: [['EMI', 100], ['Food', 30], ['Products', 20]],
    });
});

test('income-only filters leave the expense dashboard empty', () => {
    assert.deepEqual(summarizeCategories([{ type: 'Income', amount: 500 }], 'Expense'), {
        total: 0, count: 0, categories: [],
    });
});
