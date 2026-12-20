import * as React from 'react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Edit, Trash2, AlertTriangle, Calendar, DollarSign, CheckCircle, Clock, TrendingDown, TrendingUp } from 'lucide-react';
import { useFinance } from '../hooks/useFinance';
import { Deadline, Transaction, Category } from '../types';
import { formatDate, formatCurrency } from '../utils/helpers';
import { ConfirmModal } from '../components/ConfirmModal';
import { CurrencyInput } from '../components/CurrencyInput';

interface DeadlinesPageProps {
  onNavigate: (page: string) => void;
}

export const DeadlinesPage: React.FC<DeadlinesPageProps> = ({ onNavigate }) => {
  const finance = useFinance();
  const [editingDeadline, setEditingDeadline] = useState<Deadline | null>(null);

  // Nomes dos meses
  const monthNames = [
    'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
    'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'
  ];

  // Obter mês atual
  const getCurrentMonth = () => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth()
    };
  };

  const currentMonth = getCurrentMonth();
  const hasManualDateFilter = finance.selectedYear !== null || finance.selectedMonth !== null;
  const deadlinesYear = hasManualDateFilter ? finance.selectedYear : currentMonth.year;
  const deadlinesMonth = hasManualDateFilter ? finance.selectedMonth : currentMonth.month;
  const periodLabel = finance.selectedYear !== null && finance.selectedMonth !== null
    ? `${monthNames[finance.selectedMonth]} ${finance.selectedYear}`
    : finance.selectedYear !== null
      ? `Ano ${finance.selectedYear}`
      : finance.selectedMonth !== null
        ? `${monthNames[finance.selectedMonth]} (todos os anos)`
        : `${monthNames[currentMonth.month]} ${currentMonth.year}`;

  const getDeadlines = () => {
    const deadlines = finance.transactions
      .filter((transaction: Transaction) => transaction.dueDate)
      .map((transaction: Transaction) => ({
        id: transaction.id,
        description: transaction.description,
        amount: transaction.amount,
        type: transaction.type,
        dueDate: transaction.dueDate!,
        category: transaction.category,
        expenseType: transaction.expenseType,
        transactionId: transaction.id,
        isPaid: transaction.isPaid ?? false,
      }))
      .filter((deadline) => {
        const dueDate = new Date(`${deadline.dueDate.slice(0, 10)}T00:00:00`);
        if (!Number.isFinite(dueDate.getTime())) return false;
        if (deadlinesYear !== null && dueDate.getFullYear() !== deadlinesYear) return false;
        if (deadlinesMonth !== null && dueDate.getMonth() !== deadlinesMonth) return false;
        return true;
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());

    return deadlines;
  };

  const deadlines = getDeadlines();

  // Calcular estatísticas
  const getStats = () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const unpaid = deadlines.filter((d: any) => !(d.type === 'expense' && d.isPaid));
    const paid = deadlines.filter((d: any) => d.type === 'expense' && d.isPaid).length;
    const pending = unpaid.filter((d: any) => new Date(d.dueDate + 'T00:00:00') >= today).length;
    const overdue = unpaid.filter((d: any) => new Date(d.dueDate + 'T00:00:00') < today).length;
    const dueToday = unpaid.filter((d: any) => {
      const dueDate = new Date(d.dueDate + 'T00:00:00');
      return dueDate.getTime() === today.getTime();
    }).length;
    
    const dueSoon = unpaid.filter((d: any) => {
      const dueDate = new Date(d.dueDate + 'T00:00:00');
      const diffTime = dueDate.getTime() - today.getTime();
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      return diffDays > 0 && diffDays <= 7;
    }).length;

    return { paid, pending, overdue, dueToday, dueSoon };
  };

  const stats = getStats();

  const handleEditDeadline = (deadline: Deadline, updates: Partial<Deadline>) => {
    // Atualizar a transação correspondente
    if (deadline.transactionId) {
      finance.updateTransaction(deadline.transactionId, {
        description: updates.title || deadline.title,
        amount: updates.amount || deadline.amount,
        dueDate: updates.dueDate || deadline.dueDate,
        category: updates.category || deadline.category,
      });
    }
    setEditingDeadline(null);
  };

  const handleDeleteDeadline = (deadline: Deadline) => {
    // Remover a data de vencimento da transação
    if (deadline.transactionId) {
      finance.updateTransaction(deadline.transactionId, {
        dueDate: undefined,
      });
    }
  };

  const getCategoryName = (categoryId: string) => {
    const category = finance.categories.find((c: any) => c.id === categoryId);
    return category?.name || 'Sem categoria';
  };

  const getExpenseTypeName = (expenseTypeId: string) => {
    const expenseType = finance.expenseTypes.find((et: any) => et.id === expenseTypeId);
    return expenseType?.name || 'Normal';
  };

  const getStatusInfo = (dueDate: string, isPaid = false) => {
    if (isPaid) return { status: 'paid', text: 'Pago', color: 'text-green-700', bgColor: 'bg-green-100', icon: CheckCircle };
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const deadline = new Date(dueDate + 'T00:00:00');
    const diffTime = deadline.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        status: 'overdue',
        text: `Vencido há ${Math.abs(diffDays)} dia${Math.abs(diffDays) !== 1 ? 's' : ''}`,
        color: 'text-red-600',
        bgColor: 'bg-red-50',
        icon: AlertTriangle
      };
    } else if (diffDays === 0) {
      return {
        status: 'today',
        text: 'Vence hoje',
        color: 'text-orange-600',
        bgColor: 'bg-orange-50',
        icon: Clock
      };
    } else if (diffDays <= 7) {
      return {
        status: 'soon',
        text: `Vence em ${diffDays} dia${diffDays !== 1 ? 's' : ''}`,
        color: 'text-yellow-600',
        bgColor: 'bg-yellow-50',
        icon: Clock
      };
    } else {
      return {
        status: 'pending',
        text: `Vence em ${diffDays} dia${diffDays !== 1 ? 's' : ''}`,
        color: 'text-green-600',
        bgColor: 'bg-green-50',
        icon: CheckCircle
      };
    }
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-2 rounded-lg bg-primary-50">
              <Calendar className="h-6 w-6 text-primary-600" />
            </div>
            <div className="ml-4 flex-1">
              <p className="text-sm font-medium text-gray-600">Pago</p>
              <p className="text-2xl font-bold text-gray-900">{stats.paid}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-2 rounded-lg bg-green-50">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4 flex-1">
              <p className="text-sm font-medium text-gray-600">Pendentes</p>
              <p className="text-2xl font-bold text-gray-900">{stats.pending}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-2 rounded-lg bg-red-50">
              <AlertTriangle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4 flex-1">
              <p className="text-sm font-medium text-gray-600">Vencidos</p>
              <p className="text-2xl font-bold text-gray-900">{stats.overdue}</p>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-2 rounded-lg bg-orange-50">
              <Clock className="h-6 w-6 text-orange-600" />
            </div>
            <div className="ml-4 flex-1">
              <p className="text-sm font-medium text-gray-600">Vence Hoje</p>
              <p className="text-2xl font-bold text-gray-900">{stats.dueToday}</p>
            </div>
          </div>
        </div>

      </div>

      {/* Deadlines List */}
      <div className="card overflow-hidden p-0">
        {deadlines.length === 0 ? (
          <div className="text-center py-8">
            <Calendar className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-500">
              Nenhum prazo encontrado para {periodLabel}.
            </p>
          </div>
        ) : (
          <>
          <div className="space-y-3 p-3 md:hidden">
            {deadlines.map((deadline: any) => {
              const statusInfo = getStatusInfo(deadline.dueDate, deadline.type === 'expense' && deadline.isPaid);
              const StatusIcon = statusInfo.icon;
              return (
                <article key={deadline.id} className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm ${deadline.type === 'expense' && deadline.isPaid ? 'opacity-50 line-through' : ''}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs text-gray-500">Vencimento: {formatDate(deadline.dueDate)}</p>
                      <div className="mt-1 flex items-start gap-2">
                        {deadline.type === 'income' ? <TrendingUp className="mt-0.5 h-4 w-4 shrink-0 text-success-500" /> : <TrendingDown className="mt-0.5 h-4 w-4 shrink-0 text-danger-500" />}
                        <p className="break-words font-semibold text-gray-900">{deadline.description}</p>
                      </div>
                    </div>
                    <span className={`shrink-0 font-bold ${deadline.type === 'income' ? 'text-success-600' : 'text-danger-600'}`}>
                      {deadline.type === 'income' ? '+' : '-'}{formatCurrency(deadline.amount)}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    <span className="text-sm text-gray-600">{getCategoryName(deadline.category)}</span>
                    <span className="text-gray-300">·</span>
                    <span className="text-sm text-gray-600">{deadline.type === 'income' ? 'Receita' : getExpenseTypeName(deadline.expenseType)}</span>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-gray-100 pt-3">
                    <span className={`inline-flex items-center rounded-full px-2 py-1 text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}><StatusIcon className="mr-1 h-3 w-3" />{statusInfo.text}</span>
                    {deadline.type === 'expense' && <label className="flex items-center gap-2 text-sm font-medium text-gray-700"><input type="checkbox" aria-label={`Marcar ${deadline.description} como paga`} checked={deadline.isPaid} onChange={(event) => finance.updateTransaction(deadline.transactionId, { isPaid: event.target.checked })} className="h-4 w-4 accent-primary-600" />Pago</label>}
                  </div>
                </article>
              );
            })}
          </div>
          <div className="hidden overflow-x-auto p-4 md:block">
            <table className="w-full min-w-[600px]">
              <thead>
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Descrição</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Categoria</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Tipo</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Vencimento</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">Status</th>
                  <th className="text-center py-3 px-4 font-medium text-gray-700">Pago</th>
                  <th className="text-right py-3 px-4 font-medium text-gray-700">Valor</th>
                </tr>
              </thead>
              <tbody>
                {deadlines.map((deadline: any) => {
                  const statusInfo = getStatusInfo(deadline.dueDate, deadline.type === 'expense' && deadline.isPaid);
                  const StatusIcon = statusInfo.icon;
                  
                  return (
                    <tr key={deadline.id} className={`border-b border-gray-100 hover:bg-gray-50 ${deadline.type === 'expense' && deadline.isPaid ? 'opacity-50 line-through' : ''}`}>
                      <td className="py-3 px-4">
                        <div className="flex items-center">
                          <TrendingDown className="h-4 w-4 text-danger-500 mr-2" />
                          <span className="font-medium text-gray-900">
                            {deadline.description}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {getCategoryName(deadline.category)}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {deadline.type === 'income' ? 'Receita' : getExpenseTypeName(deadline.expenseType)}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">
                        {formatDate(deadline.dueDate)}
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${statusInfo.bgColor} ${statusInfo.color}`}>
                          <StatusIcon className="h-3 w-3 mr-1" />
                          {statusInfo.text}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {deadline.type === 'expense' ? <input type="checkbox" aria-label={`Marcar ${deadline.description} como paga`} checked={deadline.isPaid} onChange={(event) => finance.updateTransaction(deadline.transactionId, { isPaid: event.target.checked })} className="h-4 w-4 accent-primary-600" /> : <span className="text-gray-300">—</span>}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`font-semibold ${
                          deadline.type === 'income' ? 'text-success-600' : 'text-danger-600'
                        }`}>
                          {deadline.type === 'income' ? '+' : '-'}
                          {formatCurrency(deadline.amount)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>

      {/* Edit Form */}
      {editingDeadline && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => setEditingDeadline(null)}
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-5 shadow-xl sm:p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Editar Prazo</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Título
                </label>
                <input
                  type="text"
                  value={editingDeadline.title}
                  onChange={(e) => setEditingDeadline({ ...editingDeadline, title: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Data de Vencimento
                </label>
                <input
                  type="date"
                  value={editingDeadline.dueDate}
                  onChange={(e) => setEditingDeadline({ ...editingDeadline, dueDate: e.target.value })}
                  className="input w-full"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Valor
                </label>
                <CurrencyInput
                  value={editingDeadline.amount}
                  onChange={(amount) => setEditingDeadline({ ...editingDeadline, amount })}
                  className="input w-full"
                />
              </div>
            </div>
            <div className="flex space-x-3 mt-6">
              <button
                onClick={() => {
                  handleEditDeadline(editingDeadline, editingDeadline);
                  setEditingDeadline(null);
                }}
                className="btn btn-primary flex-1"
              >
                Salvar
              </button>
              <button
                onClick={() => setEditingDeadline(null)}
                className="btn btn-secondary flex-1"
              >
                Cancelar
              </button>
            </div>
          </div>
        </div>
        ,
        document.body,
      )}
    </div>
  );
}; 
