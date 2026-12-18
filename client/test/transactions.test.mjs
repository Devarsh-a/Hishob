import test from 'node:test';
import assert from 'node:assert/strict';
import { addTransaction, emptyTotals, netCash } from '../src/transactions.js';
import { summarizeCategories } from '../src/categories.js';

test('Stocks and Debt reduce available cash without inflating expenses', () => {
    const rows = [
        { type: 'Income', category: 'Salary', amount: 1000 },
        { type: 'Expense', category: 'EMI', amount: 150 },
        { type: 'Investment', category: 'Stocks', amount: '200' },
        { type: 'Investment', category: 'Debt', amount: 50 },
    ];
    const totals = rows.reduce(addTransaction, emptyTotals());
    assert.deepEqual(totals, { income: 1000, expense: 150, investment: 250, count: 4 });
    assert.equal(netCash(totals), 600);
    assert.equal(summarizeCategories(rows, 'Expense').total, 150);
});

test('investment allocation groups policy payments and excludes other types', () => {
    const rows = [
        { type: 'Income', amount: 900 },
        { type: 'Expense', category: 'EMI', amount: 150 },
        { type: 'Investment', category: 'Stocks', amount: 200 },
        { type: 'Investment', category: 'Debt', amount: 50 },
        { type: 'Investment', category: 'Insurance Policy', amount: '70' },
        { type: 'Investment', category: 'Insurance Policy', amount: 30 },
    ];
    assert.deepEqual(summarizeCategories(rows, 'Investment'), {
        total: 350, count: 4,
        categories: [['Stocks', 200], ['Insurance Policy', 100], ['Debt', 50]],
    });
    assert.equal(netCash(rows.reduce(addTransaction, emptyTotals())), 400);
});
