import { useState } from 'react';
import { FileDown } from 'lucide-react';
import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import jsPDF from 'jspdf';
import { formatCurrency, formatDate } from '../utils/helpers';
import type { useFinance } from '../hooks/useFinance';

type FinanceState = ReturnType<typeof useFinance>;

interface ReportsSectionProps {
  finance: FinanceState;
}

const monthNames = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const createAppLogo = async (): Promise<string> => {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Could not prepare the Simpl logo.');

  const image = new Image();
  image.src = '/simpl-wordmark.png';
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('Could not load the Simpl logo.'));
  });
  const scale = Math.min(canvas.width / image.width, canvas.height / image.height);
  const width = image.width * scale;
  const height = image.height * scale;
  context.drawImage(image, (canvas.width - width) / 2, (canvas.height - height) / 2, width, height);
  return canvas.toDataURL('image/png');
};

const getPeriodLabel = (year: number | null, month: number | null): string => {
  if (year !== null && month !== null) return `${monthNames[month]} de ${year}`;
  if (year !== null) return `Ano de ${year}`;
  if (month !== null) return `${monthNames[month]} (todos os anos)`;
  return 'Todos os períodos';
};

export const ReportsSection = ({ finance }: ReportsSectionProps) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const transactions = finance.filteredTransactions();
  const stats = finance.periodStats();
  const categoryStats = finance.categoryStats();
  const expenseTypeStats = finance.expenseTypeStats();
  const amounts = transactions.map((transaction) => transaction.amount);
  const average = (values: number[]) => values.length
    ? values.reduce((total, value) => total + value, 0) / values.length
    : 0;
  const incomes = transactions.filter((transaction) => transaction.type === 'income');
  const expenses = transactions.filter((transaction) => transaction.type === 'expense');
  const largestTransaction = amounts.length ? Math.max(...amounts) : 0;
  const smallestTransaction = amounts.length ? Math.min(...amounts) : 0;
  const mostUsedCategory = transactions.reduce<{ name: string; count: number } | null>((mostUsed, transaction) => {
    const category = finance.categories.find((item) => item.id === transaction.category)?.name || 'Sem categoria';
    const count = transactions.filter((item) => item.category === transaction.category).length;
    return !mostUsed || count > mostUsed.count ? { name: category, count } : mostUsed;
  }, null);
  const periodLabel = getPeriodLabel(finance.selectedYear, finance.selectedMonth);

  const exportReport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError(null);

    try {
      const now = new Date();
      const dateStamp = new Intl.DateTimeFormat('pt-BR', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      }).format(now).replace(/\//g, '.');
      const fileName = `relatorio-${dateStamp}`;
      const pdf = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 42;
      const right = pageWidth - margin;
      let y = 48;

      pdf.setProperties({
        title: fileName,
        subject: `Relatório financeiro: ${periodLabel}`,
        author: 'Simpl',
      });

      try {
        pdf.addImage(await createAppLogo(), 'PNG', margin, y - 8, 48, 48);
      } catch (logoError) {
        console.warn('Could not embed Simpl logo in PDF:', logoError);
      }

      pdf.setTextColor(17, 24, 39);
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(20);
      pdf.text('Relatório Financeiro', margin + 60, y + 12);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(11);
      pdf.setTextColor(75, 85, 99);
      pdf.text(`Simpl  •  ${dateStamp}`, margin + 60, y + 31);
      pdf.text(`Período: ${periodLabel}`, margin + 60, y + 47);
      y += 72;

      const ensureSpace = (height: number) => {
        if (y + height > pageHeight - margin) {
          pdf.addPage();
          y = margin;
        }
      };

      const addSectionTitle = (title: string) => {
        ensureSpace(30);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(13);
        pdf.setTextColor(31, 41, 55);
        pdf.text(title, margin, y);
        y += 20;
      };

      const addDetailRow = (label: string, value: string) => {
        ensureSpace(19);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(10);
        pdf.setTextColor(75, 85, 99);
        pdf.text(label, margin, y);
        pdf.setFont('helvetica', 'bold');
        pdf.setTextColor(31, 41, 55);
        pdf.text(value, right, y, { align: 'right' });
        y += 18;
      };

      addSectionTitle('Resumo do dashboard');
      const cardGap = 9;
      const cardWidth = (right - margin - cardGap * 3) / 4;
      const cards = [
        { label: 'Receitas', value: formatCurrency(stats.income), color: [236, 253, 245] as [number, number, number] },
        { label: 'Despesas', value: formatCurrency(stats.expenses), color: [254, 242, 242] as [number, number, number] },
        { label: 'Saldo', value: formatCurrency(stats.balance), color: [239, 246, 255] as [number, number, number] },
        { label: 'Transações', value: String(stats.transactionCount), color: [249, 250, 251] as [number, number, number] },
      ];

      cards.forEach((card, index) => {
        const x = margin + index * (cardWidth + cardGap);
        pdf.setFillColor(...card.color);
        pdf.roundedRect(x, y, cardWidth, 54, 7, 7, 'F');
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(75, 85, 99);
        pdf.text(card.label, x + 8, y + 17);
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(card.value.length > 14 ? 8 : 10);
        pdf.setTextColor(17, 24, 39);
        pdf.text(card.value, x + 8, y + 39);
      });
      y += 70;

      addSectionTitle('Indicadores');
      addDetailRow('Maior transação', formatCurrency(largestTransaction));
      addDetailRow('Menor transação', formatCurrency(smallestTransaction));
      addDetailRow('Média de receitas', formatCurrency(average(incomes.map((transaction) => transaction.amount))));
      addDetailRow('Média de despesas', formatCurrency(average(expenses.map((transaction) => transaction.amount))));
      addDetailRow('Categoria mais usada', mostUsedCategory?.name || 'Nenhuma');

      const addBreakdown = (title: string, entries: Array<{ name: string; amount: number }>) => {
        addSectionTitle(title);
        if (!entries.length) {
          addDetailRow('Sem lançamentos neste período', '—');
          return;
        }
        entries.forEach((entry) => addDetailRow(entry.name, formatCurrency(entry.amount)));
      };

      addBreakdown('Despesas por categoria', categoryStats);
      addBreakdown('Despesas por tipo', expenseTypeStats);

      addSectionTitle(`Lançamentos (${transactions.length})`);
      const drawTransactionsHeader = () => {
        pdf.setFillColor(243, 244, 246);
        pdf.rect(margin, y - 12, right - margin, 21, 'F');
        pdf.setFont('helvetica', 'bold');
        pdf.setFontSize(8);
        pdf.setTextColor(55, 65, 81);
        pdf.text('Data', margin + 5, y + 2);
        pdf.text('Descrição', margin + 65, y + 2);
        pdf.text('Categoria', margin + 260, y + 2);
        pdf.text('Tipo', margin + 365, y + 2);
        pdf.text('Valor', right - 5, y + 2, { align: 'right' });
        y += 17;
      };

      drawTransactionsHeader();
      transactions.forEach((transaction) => {
        const descriptionLines = pdf.splitTextToSize(transaction.description || '—', 185).slice(0, 2);
        const rowHeight = Math.max(19, descriptionLines.length * 11 + 5);
        if (y + rowHeight > pageHeight - margin) {
          pdf.addPage();
          y = margin;
          drawTransactionsHeader();
        }

        const category = finance.categories.find((item) => item.id === transaction.category)?.name || 'Sem categoria';
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(55, 65, 81);
        pdf.text(formatDate(transaction.date), margin + 5, y + 2);
        pdf.text(descriptionLines, margin + 65, y + 2);
        pdf.text(pdf.splitTextToSize(category, 90).slice(0, 2), margin + 260, y + 2);
        pdf.text(transaction.type === 'income' ? 'Receita' : 'Despesa', margin + 365, y + 2);
        pdf.setFont('helvetica', 'bold');
        pdf.text(formatCurrency(transaction.amount), right - 5, y + 2, { align: 'right' });
        y += rowHeight;
      });

      const pageCount = pdf.getNumberOfPages();
      for (let page = 1; page <= pageCount; page += 1) {
        pdf.setPage(page);
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(8);
        pdf.setTextColor(107, 114, 128);
        pdf.text(`Simpl  •  ${fileName}  •  Página ${page} de ${pageCount}`, margin, pageHeight - 18);
      }

      if (Capacitor.isNativePlatform()) {
        const dataUri = pdf.output('datauristring');
        const base64Data = dataUri.split('base64,')[1];
        if (!base64Data) {
          throw new Error('Falha ao gerar o arquivo PDF.');
        }

        const savedFile = await Filesystem.writeFile({
          path: `${fileName}.pdf`,
          data: base64Data,
          directory: Directory.Cache,
        });

        await Share.share({
          title: `Relatório Financeiro (${periodLabel})`,
          files: [savedFile.uri],
          dialogTitle: 'Exportar relatório em PDF',
        });
      } else {
        pdf.save(`${fileName}.pdf`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (!message.toLowerCase().includes('cancel')) {
        console.error('Error exporting PDF report:', error);
        setExportError('Não foi possível exportar o relatório. Tente novamente.');
      }
    } finally {
      setIsExporting(false);
    }
  };

  const detailCards = [
    { label: 'Maior transação', value: formatCurrency(largestTransaction) },
    { label: 'Menor transação', value: formatCurrency(smallestTransaction) },
    { label: 'Média de receitas', value: formatCurrency(average(incomes.map((transaction) => transaction.amount))) },
    { label: 'Média de despesas', value: formatCurrency(average(expenses.map((transaction) => transaction.amount))) },
  ];

  return (
    <section className="space-y-5 border-t border-gray-200 pt-6" aria-labelledby="report-section-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="report-section-title" className="text-xl font-bold text-gray-900">Relatório detalhado</h2>
          <p className="text-sm text-gray-600">Dados do período selecionado no dashboard: {periodLabel}.</p>
        </div>
        <button
          type="button"
          onClick={exportReport}
          disabled={isExporting}
          className="btn btn-primary flex w-full items-center justify-center gap-2 disabled:opacity-60 sm:w-auto"
        >
          <FileDown className="h-4 w-4" aria-hidden="true" />
          {isExporting ? 'Exportando...' : 'Exportar relatório'}
        </button>
      </div>
      {exportError && (
        <p className="rounded-lg border border-red-200 bg-danger-50 px-4 py-2 text-sm text-danger-600" role="alert">
          {exportError}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
        {detailCards.map((card) => (
          <div key={card.label} className="card">
            <p className="text-sm text-gray-600">{card.label}</p>
            <p className="mt-1 break-words text-lg font-bold text-gray-900">{card.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {[{ title: 'Despesas por categoria', entries: categoryStats }, { title: 'Despesas por tipo', entries: expenseTypeStats }].map(({ title, entries }) => (
          <div key={title} className="card">
            <h3 className="mb-4 text-base font-semibold text-gray-900">{title}</h3>
            {entries.length ? (
              <div className="space-y-3">
                {entries.map((entry) => (
                  <div key={entry.name} className="flex items-center justify-between gap-4 text-sm">
                    <span className="min-w-0 truncate text-gray-600">{entry.name}</span>
                    <span className="shrink-0 font-medium text-gray-900">{formatCurrency(entry.amount)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-sm text-gray-500">Nenhum lançamento neste período.</p>}
          </div>
        ))}
      </div>

      <div className="card">
        <h3 className="mb-4 text-base font-semibold text-gray-900">Lançamentos do período ({transactions.length})</h3>
        {transactions.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-sm">
              <thead className="border-b border-gray-200 text-xs uppercase text-gray-500">
                <tr><th className="pb-3 pr-3">Data</th><th className="pb-3 pr-3">Descrição</th><th className="pb-3 pr-3">Categoria</th><th className="pb-3 pr-3">Tipo</th><th className="pb-3 text-right">Valor</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((transaction) => (
                  <tr key={transaction.id}>
                    <td className="py-3 pr-3 text-gray-600">{formatDate(transaction.date)}</td>
                    <td className="max-w-56 truncate py-3 pr-3 font-medium text-gray-900">{transaction.description}</td>
                    <td className="py-3 pr-3 text-gray-600">{finance.categories.find((item) => item.id === transaction.category)?.name || 'Sem categoria'}</td>
                    <td className="py-3 pr-3 text-gray-600">{transaction.type === 'income' ? 'Receita' : 'Despesa'}</td>
                    <td className="py-3 text-right font-semibold text-gray-900">{formatCurrency(transaction.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="text-sm text-gray-500">Nenhum lançamento neste período.</p>}
      </div>
    </section>
  );
};
