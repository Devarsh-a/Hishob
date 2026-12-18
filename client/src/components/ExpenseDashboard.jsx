import { Progress } from 'antd';
import { summarizeExpenses } from '../expenses';

const currency = (amount) => `Rs. ${amount.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

export default function ExpenseDashboard({ transactions }) {
    const { total, emi, count, categories } = summarizeExpenses(transactions);
    if (!count) {
        return <div className="empty-state">No expenses or EMI payments match these filters.</div>;
    }

    function spendingRow([label, amount], index) {
        return (
            <div className="analytics-list__item" key={label}>
                <div className="analytics-list__row">
                    <h5>{label}</h5>
                    <span>{currency(amount)}</span>
                </div>
                <Progress percent={total ? Math.round(amount / total * 100) : 0}
                    strokeColor={index % 2 ? '#7c3aed' : '#0d9488'} />
            </div>
        );
    }

    return (
        <div className="analytics-grid analytics-grid--details">
            <section className="analytics-card">
                <div className="analytics-card__header">
                    <div className="analytics-card__title">
                        <p className="analytics-card__eyebrow">Total spending · {count} transactions</p>
                        <h3>{currency(total)}</h3>
                    </div>
                </div>
                <div className="analytics-list">
                    {[[ 'Regular expenses', total - emi ], [ 'EMI', emi ]].map(spendingRow)}
                </div>
            </section>
            <section className="analytics-card">
                <div className="analytics-card__header">
                    <h3>Spending by category</h3>
                </div>
                <div className="analytics-list">{categories.map(spendingRow)}</div>
            </section>
        </div>
    );
}
