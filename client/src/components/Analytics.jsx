import { addTransaction, categoriesByType, emptyTotals, netCash, typeColors } from '../transactions';
import React, { useState } from 'react';
import moment from 'moment';
import { Progress } from 'antd';
import { ArrowDownOutlined, ArrowUpOutlined, BarChartOutlined, PieChartOutlined, WalletOutlined, CalendarOutlined, TagsOutlined } from '@ant-design/icons';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const formatCurrency = (amount) => `Rs. ${Number(amount || 0).toLocaleString('en-IN')}`;

const groupOptions = [
    { value: 'month', label: 'Month', icon: <CalendarOutlined /> },
    { value: 'year', label: 'Year', icon: <CalendarOutlined /> },
    { value: 'category', label: 'Category', icon: <TagsOutlined /> },
];

const getGroupKey = (trs, groupBy) => {
    const d = moment(trs.date);
    if (groupBy === 'month') return d.format('MMM YYYY');
    if (groupBy === 'year') return d.format('YYYY');
    return trs.category || 'Other';
};

const sortGroups = (groups, groupBy) => {
    if (groupBy === 'category') return groups;
    return groups.sort((a, b) => {
        if (a.label < b.label) return -1;
        if (a.label > b.label) return 1;
        return 0;
    });
};

const Analytics = ({ allts, theme, filterType }) => {
    const [mode, setMode] = useState(Object.hasOwn(categoriesByType, filterType) ? filterType : 'Expense');
    const [chartView, setChartView] = useState('progress');
    const [groupBy, setGroupBy] = useState('month');

    if (!allts || allts.length === 0) {
        return <div className="empty-state">No transactions available for the selected filters.</div>;
    }

    const totals = allts.reduce(addTransaction, emptyTotals());
    const flow = totals.income + totals.expense + totals.investment;
    const counts = { Income: 0, Expense: 0, Investment: 0 };
    allts.forEach(({ type }) => { counts[type] += 1; });
    const selectedCategories = categoriesByType[mode];
    const selectedTransactions = allts.filter((transaction) => transaction.type === mode);
    const selectedTurnover = totals[mode.toLowerCase()];
    const selectedPercent = flow ? selectedTurnover / flow * 100 : 0;

    function distribution(byCount) {
        return Object.entries(typeColors).map(([type, color]) => {
            const value = byCount ? counts[type] : totals[type.toLowerCase()];
            const denominator = byCount ? totals.count : flow;
            const label = type === 'Income' ? (byCount ? 'Income Transactions' : 'Income') : type + 's';
            return (
                <div key={type} className="analytics-metrics">
                    <h5 className={type === 'Investment' ? 'investment-text' : type === 'Income' ? 'text-success' : 'text-danger'}>
                        {label}: {byCount ? value : formatCurrency(value)}
                    </h5>
                    <Progress percent={denominator ? Math.round(value / denominator * 100) : 0} strokeColor={color} />
                </div>
            );
        });
    }

    const categoryBreakdown = selectedCategories
        .map((category) => {
            const amount = selectedTransactions
                .filter((trs) => trs.category === category)
                .reduce((acc, trs) => acc + Number(trs.amount || 0), 0);

            return {
                category,
                amount,
                percent: selectedTurnover ? Number(((amount / selectedTurnover) * 100).toFixed(0)) : 0,
            };
        })
        .filter((item) => item.amount > 0);

    const groupedData = sortGroups(
        Object.values(
            allts.reduce((acc, trs) => {
                const key = getGroupKey(trs, groupBy);
                if (!acc[key]) acc[key] = { label: key, ...emptyTotals() };
                addTransaction(acc[key], trs);
                return acc;
            }, {})
        ),
        groupBy
    );

    return (
        <>
            <div className="analytics-grid analytics-grid--top">
                <div className="analytics-card">
                    <div className="analytics-card__header">
                        <div className="analytics-card__title">
                            <span className="analytics-card__icon analytics-card__icon--mix"><PieChartOutlined /></span>
                            <p className="analytics-card__eyebrow">Transaction mix</p>
                            <h3>Total Transactions: {totals.count}</h3>
                        </div>
                    </div>
                    <div className="analytics-list">{distribution(true)}</div>
                </div>
                <div className="analytics-card">
                    <div className="analytics-card__header">
                        <div className="analytics-card__title">
                            <span className="analytics-card__icon analytics-card__icon--turnover"><WalletOutlined /></span>
                            <p className="analytics-card__eyebrow">Money distribution</p>
                            <h3>Net Turnover: {formatCurrency(netCash(totals))}</h3>
                        </div>
                    </div>
                    <div className="analytics-list">{distribution(false)}</div>
                </div>
            </div>

            <div className='analytics-grid analytics-grid--details'>
                <div className='analytics-card'>
                    <div className="analytics-card__header">
                        <div className="analytics-card__title">
                            <span className="analytics-card__icon analytics-card__icon--income"><ArrowUpOutlined /></span>
                            <p className="analytics-card__eyebrow">Overview</p>
                            <h3>Income Summary</h3>
                        </div>
                    </div>
                    <div className="analytics-list">
                        <div className='analytics-list__item'>
                            <div className='analytics-list__row'>
                                <h5>Total income</h5>
                                <span>{formatCurrency(totals.income)}</span>
                            </div>
                            <Progress percent={flow ? Math.round(totals.income / flow * 100) : 0} strokeColor="#16a34a" />
                        </div>
                        <div className='analytics-list__item'>
                            <div className='analytics-list__row'>
                                <h5>Income entries</h5>
                                <span>{counts.Income}</span>
                            </div>
                            <Progress percent={Math.round(counts.Income / totals.count * 100)} strokeColor="#16a34a" />
                        </div>
                    </div>
                </div>
                <div className='analytics-card'>
                    <div className="analytics-card__header">
                        <div className="analytics-card__title">
                            <span className={`analytics-card__icon analytics-card__icon--${mode.toLowerCase()}`}>
                                {mode === 'Income' ? <ArrowUpOutlined /> : <ArrowDownOutlined />}
                            </span>
                            <p className="analytics-card__eyebrow">
                                {chartView === 'bars' ? 'Income, expenses and investments' : 'Category Analytics'}
                            </p>
                            <h3>
                                {chartView === 'bars'
                                    ? `Comparison by ${groupBy}`
                                    : `${mode} breakdown`}
                            </h3>
                        </div>
                        <div className="analytics-card__controls">
                            <div className="analytics-mode-toggle">
                                <button
                                    className={`analytics-mode-toggle__button ${chartView === 'progress' ? 'analytics-mode-toggle__button--active' : ''}`}
                                    onClick={() => setChartView('progress')}
                                    type="button"
                                >
                                    <PieChartOutlined /> Progress
                                </button>
                                <button
                                    className={`analytics-mode-toggle__button ${chartView === 'bars' ? 'analytics-mode-toggle__button--active' : ''}`}
                                    onClick={() => setChartView('bars')}
                                    type="button"
                                >
                                    <BarChartOutlined /> Compare
                                </button>
                            </div>
                            {chartView === 'bars' ? (
                                <div className="analytics-mode-toggle">
                                    {groupOptions.map((opt) => (
                                        <button
                                            key={opt.value}
                                            className={`analytics-mode-toggle__button ${groupBy === opt.value ? 'analytics-mode-toggle__button--active' : ''}`}
                                            onClick={() => setGroupBy(opt.value)}
                                            type="button"
                                        >
                                            {opt.icon} {opt.label}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="analytics-mode-toggle">
                                    {['Expense', 'Income', 'Investment'].map((type) => (
                                        <button
                                            key={type}
                                            className={`analytics-mode-toggle__button ${mode === type ? 'analytics-mode-toggle__button--active' : ''}`}
                                            onClick={() => setMode(type)}
                                            aria-pressed={mode === type}
                                            data-type={type}
                                            type="button"
                                        >
                                            {type}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="analytics-list">
                        {chartView === 'bars' ? (
                            groupedData.length === 0 ? (
                                <div className='analytics-list__item'>
                                    <div className='analytics-list__row'>
                                        <h5>No data for this grouping</h5>
                                    </div>
                                </div>
                            ) : (
                                <div className='analytics-list__item'>
                                    <ResponsiveContainer width="100%" height={320}>
                                        <BarChart data={groupedData} margin={{ top: 10, right: 20, left: 0, bottom: 5 }}>
                                            <CartesianGrid strokeDasharray="3 3" stroke={theme === 'dark' ? '#334155' : '#e2e8f0'} />
                                            <XAxis dataKey="label" tick={{ fill: theme === 'dark' ? '#cbd5e1' : '#475569', fontSize: 12 }} />
                                            <YAxis tick={{ fill: theme === 'dark' ? '#cbd5e1' : '#475569', fontSize: 12 }} />
                                            <Tooltip
                                                contentStyle={{
                                                    background: theme === 'dark' ? '#1e293b' : '#fff',
                                                    border: `1px solid ${theme === 'dark' ? '#334155' : '#e2e8f0'}`,
                                                    color: theme === 'dark' ? '#f8fafc' : '#1e293b',
                                                    borderRadius: 8,
                                                }}
                                                formatter={(value) => formatCurrency(value)}
                                            />
                                            <Legend wrapperStyle={{ color: theme === 'dark' ? '#cbd5e1' : '#475569', fontSize: 12 }} />
                                            <Bar dataKey="income" fill="#16a34a" name="Income" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="expense" fill="#dc2626" name="Expense" radius={[4, 4, 0, 0]} />
                                            <Bar dataKey="investment" fill={typeColors.Investment} name="Investment" radius={[4, 4, 0, 0]} />
                                        </BarChart>
                                    </ResponsiveContainer>
                                </div>
                            )
                        ) : (
                            <>
                                <div className='analytics-list__item'>
                                    <div className='analytics-list__row'>
                                        <h5>Total {mode.toLowerCase()}</h5>
                                        <span>{formatCurrency(selectedTurnover)}</span>
                                    </div>
                                    <Progress percent={Number(selectedPercent.toFixed(0))} strokeColor={typeColors[mode]} />
                                </div>
                                {categoryBreakdown.length === 0 ? (
                                    <div className='analytics-list__item'>
                                        <div className='analytics-list__row'>
                                            <h5>No {mode.toLowerCase()} category data</h5>
                                            <span>0</span>
                                        </div>
                                    </div>
                                ) : categoryBreakdown.map((item) => (
                                    <div className='analytics-list__item' key={`${mode}-${item.category}`}>
                                        <div className='analytics-list__row'>
                                            <h5>{item.category}</h5>
                                            <span>{formatCurrency(item.amount)}</span>
                                        </div>
                                        <Progress percent={item.percent} strokeColor={typeColors[mode]} />
                                    </div>
                                ))}
                            </>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
};

export default Analytics;
