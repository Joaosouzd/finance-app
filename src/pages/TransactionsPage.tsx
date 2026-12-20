import { useEffect, useState } from 'react';
import { Plus, Edit, Trash2, TrendingUp, TrendingDown, CalendarDays, ChevronDown } from 'lucide-react';
import { addMonths, format } from 'date-fns';
import { useFinance } from '../hooks/useFinance';
import { Transaction, Category } from '../types';
import { TransactionForm, TransactionFormSubmission } from '../components/TransactionForm';
import { ConfirmModal } from '../components/ConfirmModal';
import { formatCurrency, formatDate, getCategoryColor } from '../utils/helpers';

interface TransactionsPageProps {
  onNavigate: (page: string) => void;
  newTransactionRequest: number;
  onNewTransactionRequestHandled: () => void;
}

export const TransactionsPage = ({ onNavigate, newTransactionRequest, onNewTransactionRequestHandled }: TransactionsPageProps) => {
  const finance = useFinance();
  const [showForm, setShowForm] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [transactionToDelete, setTransactionToDelete] = useState<Transaction | null>(null);
  const [showPeriodFilter, setShowPeriodFilter] = useState(false);

  useEffect(() => {
    if (newTransactionRequest > 0) {
      setEditingTransaction(null);
      setShowForm(true);
      onNewTransactionRequestHandled();
    }
  }, [newTransactionRequest, onNewTransactionRequestHandled]);

  // Nomes dos meses
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Obter anos e meses disponíveis
  const availableYears = finance.getAvailableYears();
  const availableMonths = finance.getAvailableMonths();

  const handleAddTransaction = ({ recurrenceCount, ...transaction }: TransactionFormSubmission) => {
    const count = recurrenceCount ?? 1;
    const baseDate = new Date(`${transaction.date.slice(0, 10)}T00:00:00`);
    const baseDueDate = transaction.dueDate
      ? new Date(`${transaction.dueDate.slice(0, 10)}T00:00:00`)
      : undefined;
    for (let index = 0; index < count; index += 1) {
      finance.addTransaction({
        ...transaction,
        date: format(addMonths(baseDate, index), 'yyyy-MM-dd'),
        dueDate: baseDueDate ? format(addMonths(baseDueDate, index), 'yyyy-MM-dd') : undefined,
      });
    }
    setShowForm(false);
  };

  const handleEditTransaction = ({ recurrenceCount: _recurrenceCount, ...transaction }: TransactionFormSubmission) => {
    if (editingTransaction) {
      finance.updateTransaction(editingTransaction.id, transaction);
      setEditingTransaction(null);
    }
  };

  const handleDeleteTransaction = (transaction: Transaction) => {
    setTransactionToDelete(transaction);
    setShowConfirmModal(true);
  };

  const handleConfirmDelete = () => {
    if (transactionToDelete) {
      finance.deleteTransaction(transactionToDelete.id);
      setTransactionToDelete(null);
      setShowConfirmModal(false);
    }
  };

  // Funções para navegar entre anos e meses
  const handleYearChange = (year: number | null) => {
    finance.setSelectedYear(year);
  };

  const handleMonthChange = (month: number | null) => {
    finance.setSelectedMonth(month);
  };

  const filteredTransactions = finance.filteredTransactions().filter((t: Transaction) => {
    // Filtro por tipo
    if (finance.transactionTypeFilter !== 'all' && t.type !== finance.transactionTypeFilter) return false;
    return true;
  });

  const getCategoryName = (categoryId: string) => {
    const category = finance.categories.find((c: Category) => c.id === categoryId);
    return category?.name || 'Sem categoria';
  };

  const getExpenseTypeName = (expenseTypeId: string) => {
    const expenseType = finance.expenseTypes.find((et: any) => et.id === expenseTypeId);
    return expenseType?.name || 'Normal';
  };

  const getExpenseTypeColor = (expenseTypeId: string) => {
    const expenseType = finance.expenseTypes.find((et: any) => et.id === expenseTypeId);
    return expenseType?.color || '#6b7280';
  };

  return (
    <div className="space-y-6">
      {/* Period filter */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
        <div className="relative">
          <button type="button" onClick={() => setShowPeriodFilter((open) => !open)} className="flex min-h-11 items-center gap-2 rounded-xl border border-primary-500 bg-white px-4 py-2 font-bold text-primary-600 shadow-sm hover:bg-primary-50">
            <CalendarDays className="h-4 w-4" />
            {finance.selectedYear !== null && finance.selectedMonth !== null
              ? `${monthNames[finance.selectedMonth]} ${finance.selectedYear}`
              : finance.selectedYear !== null ? `Ano ${finance.selectedYear}`
              : finance.selectedMonth !== null ? `${monthNames[finance.selectedMonth]} (todos os anos)`
              : 'Todos os períodos'}
            <ChevronDown className="h-4 w-4" />
          </button>
          {showPeriodFilter && <>
          <button type="button" aria-label="Fechar filtro" onClick={() => setShowPeriodFilter(false)} className="fixed inset-0 z-10 cursor-default" />
          <div className="absolute left-0 z-20 mt-2 grid w-64 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-lg">
          {/* Year Filter */}
          <div className="flex flex-col space-y-1">
            <label className="text-sm font-medium text-gray-700">
              Filtre por ano:
            </label>
            <select
              value={finance.selectedYear || ''}
              onChange={(e) => handleYearChange(e.target.value ? Number(e.target.value) : null)}
              className="input w-full"
            >
              <option value="">Todos os anos</option>
              {finance.selectedYear !== null && !availableYears.includes(finance.selectedYear) && (
                <option value={finance.selectedYear}>{finance.selectedYear} (filtro preservado)</option>
              )}
              {availableYears.map((year) => (
                <option key={year} value={year}>
                  {year}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            <select value={finance.selectedMonth !== null ? finance.selectedMonth : ''} onChange={(e) => handleMonthChange(e.target.value ? Number(e.target.value) : null)} className="input w-full">
              <option value="">Todos os meses</option>
              {finance.selectedMonth !== null && !availableMonths.includes(finance.selectedMonth) && <option value={finance.selectedMonth}>{monthNames[finance.selectedMonth]} (filtro preservado)</option>}
              {availableMonths.map((month) => <option key={month} value={month}>{monthNames[month]}</option>)}
            </select>
          </div>
          </div>
          </>}
        </div>
        <button type="button" onClick={() => { finance.clearFilters(); setShowPeriodFilter(false); }} className="font-bold text-primary-600 hover:text-primary-700">Limpar</button>
        </div>
        <button onClick={() => setShowForm(true)} className="btn btn-primary ml-auto hidden min-h-11 shrink-0 items-center justify-center md:flex">
          <Plus className="mr-2 h-4 w-4" />
          Nova Transação
        </button>
      </div>

      {/* Transactions List */}
      <div className="card overflow-hidden p-0">
        <div className="flex items-end gap-2 border-b border-gray-200 px-3 pt-3">
          <button aria-pressed={finance.transactionTypeFilter === 'all'} onClick={() => finance.setTransactionTypeFilter('all')} className={`text-sm ${finance.transactionTypeFilter === 'all' ? 'relative z-10 -mb-px min-h-11 rounded-t-lg border border-b-0 border-gray-200 bg-white px-3 py-2 font-semibold text-primary-700' : 'mb-2 min-h-9 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 font-medium text-gray-500 hover:bg-gray-100'}`}>Todas</button>
          <button aria-pressed={finance.transactionTypeFilter === 'income'} onClick={() => finance.setTransactionTypeFilter('income')} className={`flex items-center text-sm ${finance.transactionTypeFilter === 'income' ? 'relative z-10 -mb-px min-h-11 rounded-t-lg border border-b-0 border-gray-200 bg-white px-3 py-2 font-semibold text-primary-700' : 'mb-2 min-h-9 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 font-medium text-gray-500 hover:bg-gray-100'}`}><TrendingUp className="mr-1.5 h-4 w-4" />Receitas</button>
          <button aria-pressed={finance.transactionTypeFilter === 'expense'} onClick={() => finance.setTransactionTypeFilter('expense')} className={`flex items-center text-sm ${finance.transactionTypeFilter === 'expense' ? 'relative z-10 -mb-px min-h-11 rounded-t-lg border border-b-0 border-gray-200 bg-white px-3 py-2 font-semibold text-primary-700' : 'mb-2 min-h-9 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 font-medium text-gray-500 hover:bg-gray-100'}`}><TrendingDown className="mr-1.5 h-4 w-4" />Despesas</button>
        </div>
        {filteredTransactions.length === 0 ? (
          <div className="p-6 text-center">
            <p className="text-gray-500">
              {finance.selectedYear && finance.selectedMonth !== null
                ? `Nenhuma transação encontrada para ${monthNames[finance.selectedMonth]}.`
                : 'Nenhuma transação encontrada.'
              }
            </p>
          </div>
        ) : (
          <>
          <div className="space-y-3 p-3 md:hidden">
            {filteredTransactions.map((transaction: Transaction) => (
              <article key={transaction.id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs text-gray-500">{formatDate(transaction.date)}</p>
                    <div className="mt-1 flex items-start gap-2">
                      {transaction.type === 'income' ? <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-success-500" /> : <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" />}
                      <p className="break-words font-semibold text-gray-900">{transaction.description}</p>
                    </div>
                  </div>
                  <span className={`shrink-0 font-bold ${transaction.type === 'income' ? 'text-success-600' : 'text-danger-600'}`}>
                    {transaction.type === 'income' ? '+' : '-'}{formatCurrency(transaction.amount)}
                  </span>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <span className="inline-flex rounded-full px-2 py-1 text-xs font-medium" style={{ backgroundColor: `${getCategoryColor(transaction.category, finance.categories)}20`, color: getCategoryColor(transaction.category, finance.categories) }}>{getCategoryName(transaction.category)}</span>
                  {transaction.type === 'income' ? <span className="text-xs font-medium text-success-600">Receita</span> : <span className="inline-flex rounded-full px-2 py-1 text-xs font-medium" style={{ backgroundColor: `${getExpenseTypeColor(transaction.expenseType || 'normal')}20`, color: getExpenseTypeColor(transaction.expenseType || 'normal') }}>{getExpenseTypeName(transaction.expenseType || 'normal')}</span>}
                </div>
                {transaction.dueDate && <p className="mt-3 text-sm text-gray-600">Vencimento: <span className="font-medium text-gray-900">{formatDate(transaction.dueDate)}</span></p>}
                <div className="mt-3 flex justify-end gap-4 border-t border-gray-100 pt-3">
                  <button onClick={() => setEditingTransaction(transaction)} className="inline-flex items-center gap-1 text-sm font-medium text-gray-600" aria-label={`Editar ${transaction.description}`}><Edit className="h-4 w-4" />Editar</button>
                  <button onClick={() => handleDeleteTransaction(transaction)} className="inline-flex items-center gap-1 text-sm font-medium text-danger-600" aria-label={`Excluir ${transaction.description}`}><Trash2 className="h-4 w-4" />Excluir</button>
                </div>
              </article>
            ))}
          </div>
          <div className="hidden overflow-x-auto p-4 md:block">
            <table className="w-full min-w-[680px]">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Data</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Descrição</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Categoria</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Tipo</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Vencimento</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-700">Valor</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-700">Ações</th>
                </tr>
              </thead>
              <tbody>
                {filteredTransactions.map((transaction: Transaction) => (
                  <tr key={transaction.id} className="border-b border-gray-100 hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {formatDate(transaction.date)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex items-center">
                        {transaction.type === 'income' ? (
                          <TrendingUp className="h-4 w-4 text-success-500 mr-2" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-danger-500 mr-2" />
                        )}
                        <span className="font-medium text-gray-900">
                          {transaction.description}
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                        style={{
                          backgroundColor: `${getCategoryColor(transaction.category, finance.categories)}20`,
                          color: getCategoryColor(transaction.category, finance.categories),
                        }}
                      >
                        {getCategoryName(transaction.category)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {transaction.type === 'income' ? (
                        <span className="text-success-600 font-medium">Receita</span>
                      ) : (
                        <span
                          className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium"
                          style={{
                            backgroundColor: `${getExpenseTypeColor(transaction.expenseType || 'normal')}20`,
                            color: getExpenseTypeColor(transaction.expenseType || 'normal'),
                          }}
                        >
                          {getExpenseTypeName(transaction.expenseType || 'normal')}
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">
                      {transaction.dueDate ? (
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          new Date(transaction.dueDate + 'T00:00:00') < new Date() 
                            ? 'bg-red-100 text-red-800' 
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {formatDate(transaction.dueDate)}
                        </span>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <span
                        className={`font-semibold ${
                          transaction.type === 'income' ? 'text-success-600' : 'text-danger-600'
                        }`}
                      >
                        {transaction.type === 'income' ? '+' : '-'}
                        {formatCurrency(transaction.amount)}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <div className="flex justify-center space-x-2">
                        <button
                          onClick={() => setEditingTransaction(transaction)}
                          className="text-gray-400 hover:text-gray-600"
                          title="Editar transação"
                        >
                          <Edit className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => handleDeleteTransaction(transaction)}
                          className="text-gray-400 hover:text-danger-600"
                          title="Excluir transação"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Forms */}
      {showForm && (
        <TransactionForm
          categories={finance.categories}
          expenseTypes={finance.expenseTypes}
          onSubmit={handleAddTransaction}
          onCancel={() => setShowForm(false)}
        />
      )}

      {editingTransaction && (
        <TransactionForm
          transaction={editingTransaction}
          categories={finance.categories}
          expenseTypes={finance.expenseTypes}
          onSubmit={handleEditTransaction}
          onCancel={() => setEditingTransaction(null)}
        />
      )}

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setTransactionToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Confirmar Exclusão"
        message={`Tem certeza que deseja excluir a transação "${transactionToDelete?.description}"? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        cancelText="Cancelar"
        type="danger"
      />
    </div>
  );
}; 
