export const expenseCategories = ['Food', 'Entertainment', 'Travel', 'Utilities', 'Groceries', 'Products', 'Savings', 'EMI'];

export function summarizeCategories(transactions, type) {
    const categories = new Map();
    let total = 0;
    let count = 0;
    for (const transaction of transactions) {
        if (transaction.type !== type) continue;
        const amount = Number(transaction.amount || 0);
        const category = transaction.category || 'Other';
        total += amount;
        count += 1;
        categories.set(category, (categories.get(category) || 0) + amount);
    }
    return { total, count, categories: [...categories].sort((a, b) => b[1] - a[1]) };
}
