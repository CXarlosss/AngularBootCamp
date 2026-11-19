import { CATALOG } from '../store/usePlannerStore';
import { useDraggable } from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, PaintBucket, Hammer, Wrench, Search } from 'lucide-react';
import { cn } from '../lib/utils';
import { useState } from 'react';

export function SidebarCatalog({ mobileOpen = false }: { mobileOpen?: boolean }) {
  const [searchTerm, setSearchTerm] = useState('');

  const filteredCatalog = CATALOG.filter(item => 
    item.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
    item.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className={cn(
      "w-80 h-full bg-[#111520]/90 backdrop-blur-xl border-r border-slate-700/50 flex flex-col z-30 lg:z-10 shadow-[10px_0_30px_rgba(0,0,0,0.15)] transition-transform duration-300 ease-in-out",
      "absolute lg:relative left-0",
      mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
    )}>
      <div className="p-5 border-b border-slate-700/50">
        <h2 className="text-lg font-black text-white tracking-wide uppercase font-mono">Catalog</h2>
        <p className="text-[11px] text-slate-400 uppercase tracking-widest mt-1 font-semibold">Drag & Drop Items</p>
        
        <div className="mt-4 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
          <input 
            type="text" 
            placeholder="Search materials..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-[#161c28] border border-slate-700/60 rounded-xl py-2 pl-9 pr-4 text-sm text-slate-200 placeholder:text-slate-500 outline-none focus:border-emerald-500/40 focus:ring-1 focus:ring-emerald-500/30 transition-all"
          />
        </div>
      </div>
      <div className="flex-1 overflow-y-auto custom-scrollbar p-5 flex flex-col gap-3">
        {filteredCatalog.map((item) => (
          <DraggableCatalogItem key={item.id} item={item} />
        ))}
      </div>
    </div>
  );
}

function DraggableCatalogItem({ item }: { item: typeof CATALOG[0] }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: `catalog-${item.id}`,
    data: {
      type: 'catalogItem',
      catalogItemId: item.id,
    }
  });

  const Icon = item.category === 'material' ? PaintBucket : item.category === 'labor' ? Wrench : Hammer;

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      className={cn(
        "flex items-center gap-3 p-3 rounded-xl border border-slate-800 bg-[#161c28]/70 cursor-grab transition-all duration-200 hover:border-slate-600 hover:bg-[#1c2333] hover:translate-x-0.5 hover:shadow-md touch-none",
        isDragging && "opacity-50 ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-950/20"
      )}
    >
      <div className="text-slate-500">
        <GripVertical size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex justify-between items-start mb-1">
          <h3 className="text-sm font-semibold text-slate-200 truncate pr-2">{item.name}</h3>
          <span className="text-[9px] uppercase tracking-widest font-bold px-1.5 py-0.5 rounded-md bg-slate-800 text-slate-400 border border-slate-700/50">
            {item.category === 'material' ? 'MAT' : item.category === 'labor' ? 'LAB' : 'MIX'}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <Icon size={12} className="text-slate-500" />
          <p className="text-xs font-mono text-emerald-400 font-semibold">
            ${item.cost.toLocaleString()} {item.costType === 'per_sqm' ? '/ m²' : 'Fixed'}
          </p>
        </div>
      </div>
    </div>
  );
}
