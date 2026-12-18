import { expenseCategories } from './categories.js';

export const categoriesByType = {
    Income: ['Salary', 'Dividend', 'Gift'],
    Expense: expenseCategories,
    Investment: ['Stocks', 'Debt', 'Insurance Policy'],
};

export const typeColors = { Income: '#16a34a', Expense: '#dc2626', Investment: '#eab308' };

export function emptyTotals() {
    return { income: 0, expense: 0, investment: 0, count: 0 };
}

export function addTransaction(totals, { type, amount }) {
    if (Object.hasOwn(categoriesByType, type)) {
        totals[type.toLowerCase()] += Number(amount || 0);
        totals.count += 1;
    }
    return totals;
}

export const netCash = ({ income, expense, investment }) => income - expense - investment;
