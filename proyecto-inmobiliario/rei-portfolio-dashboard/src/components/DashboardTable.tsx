import { useMemo, useRef, useState } from 'react';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getGroupedRowModel,
  getExpandedRowModel,
  flexRender,
} from '@tanstack/react-table';
import type {
  ColumnDef,
  SortingState,
} from '@tanstack/react-table';
import type { PortfolioProperty } from '../../../shared/src/lib/apiClient';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { useDashboardStore } from '../store/useDashboardStore';
import { getActiveScenarioConfig } from './ScenarioParameters';
import { Trash2 } from 'lucide-react';

interface DashboardTableProps {
  data: PortfolioProperty[];
  cityFilter: string | null;
  assetTypeFilter: string | null;
  onRemove?: (ppId: string) => Promise<void>;
}

export const DashboardTable = ({ data, cityFilter, assetTypeFilter, onRemove }: DashboardTableProps) => {
  const [sorting, setSorting] = useState<SortingState>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const { activeScenario, customScenario } = useDashboardStore();
  const scenario = getActiveScenarioConfig(activeScenario, customScenario);

  const columns = useMemo<ColumnDef<PortfolioProperty>[]>(
    () => [
      {
        id: 'nameAndLocation',
        accessorFn: (row) => `${row.property.title} (${row.property.city})`,
        header: 'Property Name & Location',
        cell: (info) => <div className="font-semibold text-slate-200">{info.getValue() as string}</div>,
      },
      {
        id: 'assetType',
        accessorFn: () => 'Residential',
        header: 'Asset Type',
        cell: (info) => <div className="text-slate-400">{info.getValue() as string}</div>,
      },
      {
        id: 'purchasePrice',
        accessorFn: (row) => row.actualPurchasePrice,
        header: 'Purchase Price',
        cell: (info) => `$${(info.getValue() as number / 1000000).toFixed(1)}M`,
      },
      {
        id: 'currentValue',
        accessorFn: (row) => row.actualPurchasePrice * (1 + scenario.inflationRate / 100),
        header: 'Current Value',
        cell: (info) => `$${(info.getValue() as number / 1000000).toFixed(1)}M`,
      },
      {
        id: 'occupancy',
        accessorFn: () => Math.max(0, 100 - (5 + scenario.vacancyModifier)),
        header: 'Occupancy',
        cell: (info) => `${info.getValue() as number}%`,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => {
          const rawRent = row.original.property.financials?.estimatedMonthlyRent || 0;
          const rawExpenses = (row.original.property.financials?.operatingExpenses || 0) / 12;
          
          const rent = rawRent * (1 + scenario.rentIncrease / 100);
          const expenses = rawExpenses * (1 + scenario.expenseIncrease / 100);
          const vacancy = Math.max(0, 5 + scenario.vacancyModifier) / 100;
          
          const income = rent * (1 - vacancy);
          
          const r = (scenario.mortgageInterestRate / 100) / 12;
          const n = 30 * 12;
          const amount = row.original.actualPurchasePrice - row.original.downPayment;
          const mortgage = amount > 0 && r > 0 ? amount * (r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1) : 0;
          
          const net = income - expenses - mortgage;
          
          const isPerforming = net > 0;
          return (
            <Badge 
              variant="outline" 
              className={
                isPerforming 
                  ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20 uppercase tracking-[0.15em] text-[9px] py-1 px-3 shadow-[0_0_10px_rgba(16,185,129,0.2)]" 
                  : "bg-indigo-500/10 text-indigo-400 border-indigo-500/20 uppercase tracking-[0.15em] text-[9px] py-1 px-3 shadow-[0_0_10px_rgba(99,102,241,0.2)]"
              }
            >
              {isPerforming ? 'Performing' : 'Stable'}
            </Badge>
          );
        },
      },
      {
        id: 'actions',
        header: '',
        cell: ({ row }) => (
          <button 
            onClick={async (e) => {
              e.stopPropagation();
              if (onRemove) {
                setDeletingId(row.original.id);
                try { await onRemove(row.original.id); } 
                finally { setDeletingId(null); }
              }
            }}
            disabled={deletingId === row.original.id}
            className="p-2 text-slate-500 hover:text-red-400 hover:bg-red-400/10 rounded-lg transition-colors disabled:opacity-50"
            title="Remove asset"
          >
            <Trash2 size={16} />
          </button>
        )
      }
    ] as ColumnDef<PortfolioProperty>[],
    [onRemove, deletingId, scenario]
  );

  const filteredData = useMemo(() => {
    return data.filter(item => {
      let match = true;
      if (cityFilter && item.property.city !== cityFilter) match = false;
      return match;
    });
  }, [data, cityFilter, assetTypeFilter]);

  const table = useReactTable({
    data: filteredData,
    columns,
    state: {
      sorting,
    },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const { rows } = table.getRowModel();

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-700/50 bg-[#161c28]/80 backdrop-blur-xl shadow-[0_8px_30px_rgb(0,0,0,0.35)] relative flex-1 flex flex-col">
      <div className="max-h-[500px] overflow-auto relative">
        <Table>
          <TableHeader className="sticky top-0 bg-slate-900/80 backdrop-blur-xl z-10 border-b border-slate-700/50 shadow-sm">
            {table.getHeaderGroups().map((headerGroup) => (
              <TableRow key={headerGroup.id} className="hover:bg-transparent border-none">
                {headerGroup.headers.map((header) => {
                  return (
                    <TableHead 
                      key={header.id}
                      onClick={header.column.getToggleSortingHandler()}
                      className="cursor-pointer select-none text-slate-400 font-bold tracking-wider text-xs uppercase h-14"
                    >
                      {flexRender(
                        header.column.columnDef.header,
                        header.getContext()
                      )}
                      {{
                        asc: ' 🔼',
                        desc: ' 🔽',
                      }[header.column.getIsSorted() as string] ?? null}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.length === 0 ? (
              <TableRow className="border-slate-800/60 hover:bg-transparent">
                <TableCell colSpan={columns.length} className="h-32 text-center text-slate-500 font-mono text-sm">
                  No assets found in this portfolio.
                </TableCell>
              </TableRow>
            ) : (
              rows.map((row) => (
                <TableRow 
                  key={row.id}
                  className="border-b border-slate-800/60 hover:bg-slate-800/40 transition-colors duration-150"
                >
                  {row.getVisibleCells().map((cell) => (
                    <TableCell key={cell.id} className="py-3">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </TableCell>
                  ))}
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
};
