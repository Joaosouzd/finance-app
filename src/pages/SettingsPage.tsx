import * as React from 'react';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Edit, Trash2, Palette, Tag, CreditCard, Calendar, BarChart3, Moon, Sun } from 'lucide-react';
import { Category, ExpenseType } from '../types';
import { generateId } from '../utils/helpers';
import { ConfirmModal } from '../components/ConfirmModal';
import { useFinance } from '../hooks/useFinance';

interface SettingsPageProps {
  onNavigate: (page: string) => void;
  isDarkTheme: boolean;
  onThemeChange: (isDarkTheme: boolean) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({ isDarkTheme, onThemeChange }) => {
  const finance = useFinance();
  const [showCategoryForm, setShowCategoryForm] = useState(false);
  const [showExpenseTypeForm, setShowExpenseTypeForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingExpenseType, setEditingExpenseType] = useState<ExpenseType | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState<{ type: 'category' | 'expenseType', item: Category | ExpenseType } | null>(null);

  // Category form state
  const [categoryForm, setCategoryForm] = useState({
    name: '',
    type: 'expense' as 'income' | 'expense',
    color: '#3b82f6'
  });

  // Expense type form state
  const [expenseTypeForm, setExpenseTypeForm] = useState({
    name: '',
    description: '',
    color: '#3b82f6'
  });

  // Category handlers
  const handleAddCategory = () => {
    if (categoryForm.name.trim()) {
      finance.addCategory({
        name: categoryForm.name.trim(),
        type: categoryForm.type,
        color: categoryForm.color,
      });
      setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
      setShowCategoryForm(false);
    }
  };

  const handleEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      type: category.type,
      color: category.color,
    });
  };

  const handleDeleteCategory = (category: Category) => {
    setItemToDelete({ type: 'category', item: category });
    setShowConfirmModal(true);
  };

  // Expense type handlers
  const handleAddExpenseType = () => {
    if (expenseTypeForm.name.trim()) {
      finance.addExpenseType({
        name: expenseTypeForm.name.trim(),
        description: expenseTypeForm.description.trim(),
        color: expenseTypeForm.color,
        isDefault: false,
      });
      setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
      setShowExpenseTypeForm(false);
    }
  };

  const handleEditExpenseType = (expenseType: ExpenseType) => {
    setEditingExpenseType(expenseType);
    setExpenseTypeForm({
      name: expenseType.name,
      description: expenseType.description,
      color: expenseType.color,
    });
  };

  const handleDeleteExpenseType = (expenseType: ExpenseType) => {
    setItemToDelete({ type: 'expenseType', item: expenseType });
    setShowConfirmModal(true);
  };

  const handleSaveCategoryEdit = () => {
    if (editingCategory && categoryForm.name.trim()) {
      finance.updateCategory(editingCategory.id, {
        name: categoryForm.name.trim(),
        type: categoryForm.type,
        color: categoryForm.color,
      });
      setShowCategoryForm(false);
      setEditingCategory(null);
      setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
    }
  };

  const handleSaveExpenseTypeEdit = () => {
    if (editingExpenseType && expenseTypeForm.name.trim()) {
      finance.updateExpenseType(editingExpenseType.id, {
        name: expenseTypeForm.name.trim(),
        description: expenseTypeForm.description.trim(),
        color: expenseTypeForm.color,
      });
      setShowExpenseTypeForm(false);
      setEditingExpenseType(null);
      setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
    }
  };

  const handleConfirmDelete = () => {
    if (itemToDelete) {
      if (itemToDelete.type === 'category') {
        finance.deleteCategory(itemToDelete.item.id);
      } else {
        finance.deleteExpenseType(itemToDelete.item.id);
      }
      setItemToDelete(null);
      setShowConfirmModal(false);
    }
  };

  const openCategoryForm = (category?: Category) => {
    if (category) {
      handleEditCategory(category);
    } else {
      setEditingCategory(null);
      setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
    }
    setShowCategoryForm(true);
  };

  const openExpenseTypeForm = (expenseType?: ExpenseType) => {
    if (expenseType) {
      handleEditExpenseType(expenseType);
    } else {
      setEditingExpenseType(null);
      setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
    }
    setShowExpenseTypeForm(true);
  };

  const incomeCategories = finance.categories.filter((c: Category) => c.type === 'income');
  const expenseCategories = finance.categories.filter((c: Category) => c.type === 'expense');

  return (
    <div className="space-y-6">
      <div className="-mx-3 -mt-3 mb-4 flex h-24 items-center justify-center px-4 sm:-mx-5 sm:-mt-5 lg:-mx-6 md:hidden">
        <img src="/simpl-wordmark.png" alt="Simpl" className="max-h-16 w-28 translate-y-[9px] object-contain" />
      </div>
      <section className="card flex flex-col gap-4 md:!mt-0 sm:flex-row sm:items-center sm:justify-between" aria-labelledby="theme-setting-title">
        <div className="flex items-start gap-3">
          {isDarkTheme ? <Moon className="mt-0.5 h-5 w-5 text-primary-600" aria-hidden="true" /> : <Sun className="mt-0.5 h-5 w-5 text-primary-600" aria-hidden="true" />}
          <div>
            <h2 id="theme-setting-title" className="font-semibold text-gray-900">Tema escuro</h2>
            <p className="text-sm text-gray-600">Ative uma aparência escura em todas as telas do app.</p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={isDarkTheme}
          aria-label="Ativar tema escuro"
          onClick={() => onThemeChange(!isDarkTheme)}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2 ${isDarkTheme ? 'bg-primary-600' : 'bg-gray-300'}`}
        >
          <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${isDarkTheme ? 'translate-x-6' : 'translate-x-1'}`} />
        </button>
      </section>

      {/* Categories Section */}
      <div className="card">
        <div className="flex flex-col items-stretch justify-between gap-4 mb-6 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <Tag className="h-5 w-5 mr-2" />
            Categorias
          </h2>
          <button
            onClick={() => openCategoryForm()}
              className="btn btn-primary flex w-full items-center justify-center sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            Nova Categoria
          </button>
        </div>

        {/* Income Categories */}
        <div className="space-y-3 mb-6">
          <h3 className="text-md font-medium text-gray-700 mb-3">Receitas</h3>
          {incomeCategories.map((category: Category) => (
            <div
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              <div className="flex items-center">
                <div
                  className="w-4 h-4 rounded-full mr-3"
                  style={{ backgroundColor: category.color }}
                />
                <span className="font-medium text-gray-900">{category.name}</span>
              </div>
              <div className="flex space-x-2">
                {editingCategory?.id === category.id ? (
                  <>
                    <input
                      type="text"
                      value={categoryForm.name}
                      onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                      className="input max-w-xs"
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveCategoryEdit()}
                    />
                    <button
                      onClick={handleSaveCategoryEdit}
                      className="btn btn-success btn-sm"
                    >
                      Salvar
                    </button>
                    <button
                      onClick={() => {
                        setEditingCategory(null);
                        setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleEditCategory(category)}
                      className="text-gray-400 hover:text-gray-600"
                      title="Editar categoria"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(category)}
                      className="text-gray-400 hover:text-danger-600"
                      title="Excluir categoria"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Expense Categories */}
        <div className="space-y-3">
          <h3 className="text-md font-medium text-gray-700 mb-3">Despesas</h3>
          {expenseCategories.map((category: Category) => (
            <div
              key={category.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white p-3"
            >
              <div className="flex items-center">
                <div
                  className="w-4 h-4 rounded-full mr-3"
                  style={{ backgroundColor: category.color }}
                />
                <span className="font-medium text-gray-900">{category.name}</span>
              </div>
              <div className="flex space-x-2">
                <button
                  onClick={() => openCategoryForm(category)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <Edit className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDeleteCategory(category)}
                  className="text-gray-400 hover:text-danger-600"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Expense Types Section */}
      <div className="card">
        <div className="flex flex-col items-stretch justify-between gap-4 mb-6 sm:flex-row sm:items-center">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center">
            <CreditCard className="h-5 w-5 mr-2" />
            Tipos de Despesa
          </h2>
          <button
            onClick={() => openExpenseTypeForm()}
              className="btn btn-primary flex w-full items-center justify-center sm:w-auto"
          >
            <Plus className="h-4 w-4 mr-2" />
            Novo Tipo
          </button>
        </div>

        {/* Expense Types List */}
        <div className="space-y-3">
          {finance.expenseTypes.map((expenseType: ExpenseType) => (
            <div
              key={expenseType.id}
              className={`flex ${editingExpenseType?.id === expenseType.id ? 'flex-wrap' : 'h-20'} items-center gap-3 rounded-lg border border-gray-200 bg-white p-3`}
            >
              <div className="flex min-w-0 flex-1 items-center">
                <div
                  className="w-4 h-4 rounded-full mr-3"
                  style={{ backgroundColor: expenseType.color }}
                />
                <div className="min-w-0 flex-1">
                  <span className="block truncate font-medium text-gray-900">{expenseType.name}</span>
                  <p className="truncate text-sm text-gray-600">{expenseType.description}</p>
                </div>
              </div>
              <div className="ml-auto flex shrink-0 items-center justify-end gap-2">
                {editingExpenseType?.id === expenseType.id ? (
                  <>
                    <input
                      type="text"
                      value={expenseTypeForm.name}
                      onChange={(e) => setExpenseTypeForm(prev => ({ ...prev, name: e.target.value }))}
                      className="input max-w-xs"
                      onKeyPress={(e) => e.key === 'Enter' && handleSaveExpenseTypeEdit()}
                    />
                    <input
                      type="color"
                      value={expenseTypeForm.color}
                      onChange={(e) => setExpenseTypeForm(prev => ({ ...prev, color: e.target.value }))}
                      className="w-10 h-8 border border-gray-300 rounded cursor-pointer"
                    />
                    <button
                      onClick={handleSaveExpenseTypeEdit}
                      className="btn btn-success btn-sm"
                    >
                      Salvar
                    </button>
                    <button
                      onClick={() => {
                        setEditingExpenseType(null);
                        setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
                      }}
                      className="btn btn-secondary btn-sm"
                    >
                      Cancelar
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      onClick={() => handleEditExpenseType(expenseType)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      title="Editar tipo de despesa"
                    >
                      <Edit className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteExpenseType(expenseType)}
                      className="flex h-9 w-9 items-center justify-center rounded-lg text-gray-400 hover:bg-gray-100 hover:text-danger-600"
                      title="Excluir tipo de despesa"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Confirm Modal */}
      <ConfirmModal
        isOpen={showConfirmModal}
        onClose={() => {
          setShowConfirmModal(false);
          setItemToDelete(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Confirmar Exclusão"
        message={`Tem certeza que deseja excluir ${
          itemToDelete?.type === 'category' ? 'a categoria' : 'o tipo de despesa'
        } "${itemToDelete?.item.name}"? Esta ação não pode ser desfeita.`}
        confirmText="Excluir"
        cancelText="Cancelar"
        type="danger"
      />

      {/* Category Form Modal */}
      {showCategoryForm && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => {
              setShowCategoryForm(false);
              setEditingCategory(null);
              setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
            }}
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-5 shadow-xl sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingCategory ? 'Editar Categoria' : 'Nova Categoria'}
              </h2>
              <button
                onClick={() => {
                  setShowCategoryForm(false);
                  setEditingCategory(null);
                  setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <Plus className="h-6 w-6 rotate-45" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  value={categoryForm.name}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, name: e.target.value }))}
                  className="input w-full"
                  placeholder="Nome da categoria"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tipo *
                </label>
                <div className="flex space-x-2">
                  <button
                    type="button"
                    onClick={() => setCategoryForm(prev => ({ ...prev, type: 'income' }))}
                    className={`flex-1 py-2 px-4 rounded-lg font-medium ${
                      categoryForm.type === 'income'
                        ? 'bg-success-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Receita
                  </button>
                  <button
                    type="button"
                    onClick={() => setCategoryForm(prev => ({ ...prev, type: 'expense' }))}
                    className={`flex-1 py-2 px-4 rounded-lg font-medium ${
                      categoryForm.type === 'expense'
                        ? 'bg-danger-500 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    Despesa
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cor
                </label>
                <input
                  type="color"
                  value={categoryForm.color}
                  onChange={(e) => setCategoryForm(prev => ({ ...prev, color: e.target.value }))}
                  className="w-full h-10 border border-gray-300 rounded cursor-pointer"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={editingCategory ? handleSaveCategoryEdit : handleAddCategory}
                  className="btn btn-primary flex-1"
                  disabled={!categoryForm.name.trim()}
                >
                  {editingCategory ? 'Atualizar' : 'Adicionar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowCategoryForm(false);
                    setEditingCategory(null);
                    setCategoryForm({ name: '', type: 'expense', color: '#3b82f6' });
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}

      {/* Expense Type Form Modal */}
      {showExpenseTypeForm && createPortal(
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => {
              setShowExpenseTypeForm(false);
              setEditingExpenseType(null);
              setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
            }}
          />
          <div className="relative z-10 max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-lg bg-white p-5 shadow-xl sm:p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-semibold text-gray-900">
                {editingExpenseType ? 'Editar Tipo de Despesa' : 'Novo Tipo de Despesa'}
              </h2>
              <button
                onClick={() => {
                  setShowExpenseTypeForm(false);
                  setEditingExpenseType(null);
                  setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <Plus className="h-6 w-6 rotate-45" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nome *
                </label>
                <input
                  type="text"
                  value={expenseTypeForm.name}
                  onChange={(e) => setExpenseTypeForm(prev => ({ ...prev, name: e.target.value }))}
                  className="input w-full"
                  placeholder="Nome do tipo"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Descrição
                </label>
                <textarea
                  value={expenseTypeForm.description}
                  onChange={(e) => setExpenseTypeForm(prev => ({ ...prev, description: e.target.value }))}
                  className="input w-full"
                  rows={3}
                  placeholder="Descrição do tipo de despesa"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Cor
                </label>
                <input
                  type="color"
                  value={expenseTypeForm.color}
                  onChange={(e) => setExpenseTypeForm(prev => ({ ...prev, color: e.target.value }))}
                  className="w-full h-10 border border-gray-300 rounded cursor-pointer"
                />
              </div>

              <div className="flex space-x-3 pt-4">
                <button
                  onClick={editingExpenseType ? handleSaveExpenseTypeEdit : handleAddExpenseType}
                  className="btn btn-primary flex-1"
                  disabled={!expenseTypeForm.name.trim()}
                >
                  {editingExpenseType ? 'Atualizar' : 'Adicionar'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowExpenseTypeForm(false);
                    setEditingExpenseType(null);
                    setExpenseTypeForm({ name: '', description: '', color: '#3b82f6' });
                  }}
                  className="btn btn-secondary flex-1"
                >
                  Cancelar
                </button>
              </div>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}; 
