export const isExpense = ({ type }) => type === 'Expense' || type === 'EMI';

export function summarizeExpenses(transactions) {
    const expenses = transactions.filter(isExpense);
    const categories = new Map();
    let total = 0;
    let emi = 0;
    for (const transaction of expenses) {
        const amount = Number(transaction.amount || 0);
        const category = transaction.category || 'Other';
        total += amount;
        if (transaction.type === 'EMI') emi += amount;
        categories.set(category, (categories.get(category) || 0) + amount);
    }
    return {
        total,
        emi,
        count: expenses.length,
        categories: [...categories].sort((a, b) => b[1] - a[1]),
    };
}
