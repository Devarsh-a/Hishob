import dayjs from 'dayjs';
import { summarizeCategories } from '../categories';

const currency = (amount) => `Rs. ${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
const expenseColors = ['#0d9488', '#635bdf', '#e68a15', '#db5076', '#3182ce', '#72962a', '#a855f7', '#64748b'];

const investmentColors = { Stocks: '#facc15', Debt: '#ca8a04', 'Insurance Policy': '#fde68a' };

export default function CategoryDashboard({ transactions, type }) {
    const investing = type === 'Investment';
    const { total, count, categories } = summarizeCategories(transactions, type);
    if (!count) {
        return <div className="empty-state">No {investing ? 'investments' : 'expenses'} match these filters.</div>;
    }

    const colorFor = (label, index) => investing
        ? investmentColors[label] || '#a16207'
        : expenseColors[index % expenseColors.length];
    let offset = 0;
    const segments = categories.map(([label, amount], index) => {
        const start = offset;
        offset += amount / total * 100;
        return `${colorFor(label, index)} ${start}% ${offset}%`;
    });
    const entries = transactions.filter((item) => item.type === type);

    return (
        <div className="analytics-grid analytics-grid--details spending">
            <section className="analytics-card spending-overview">
                <h3>{investing ? 'Total invested' : 'Total spending'}</h3>
                <strong className={investing ? 'investment-text' : undefined}>{currency(total)}</strong>
                <div className="spending-ring" style={{ background: `conic-gradient(${segments.join(',')})` }}>
                    <div>
                        <strong>{count}</strong>
                        {count === 1 ? 'transaction' : 'transactions'}
                    </div>
                </div>
                <div className="analytics-list__row">
                    <span>Average {investing ? 'investment' : 'expense'}</span>
                    <strong>{currency(total / count)}</strong>
                </div>
            </section>
            <section className="analytics-card">
                <h3>{investing ? 'Investments by category' : 'Spending by category'}</h3>
                {investing && <p>Percentages show each category’s share of contributions in the selected period.</p>}
                <p>Select a category to see its transactions.</p>
                {categories.map(([label, amount], index) => {
                    const share = amount / total * 100;
                    return (
                        <details key={label} className="spending-category"
                            style={{ '--category-color': colorFor(label, index) }}>
                            <summary>
                                <strong>{label}</strong>
                                <span>{share < 0.1 ? '<0.1' : Number(share.toFixed(1))}%</span>
                                <strong>{currency(amount)}</strong>
                            </summary>
                            {entries.filter((item) => (item.category || 'Other') === label).map((item) => (
                                <div className="spending-payment" key={item._id}>
                                    <span>{dayjs(item.date).format('D MMM YYYY')}</span>
                                    <span>{item.description}</span>
                                    <strong>{currency(Number(item.amount))}</strong>
                                </div>
                            ))}
                        </details>
                    );
                })}
            </section>
        </div>
    );
}
