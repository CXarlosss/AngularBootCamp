import { useDroppable } from '@dnd-kit/core';
import { SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { usePlannerStore, CATALOG } from '../store/usePlannerStore';
import { cn } from '../lib/utils';
import { GripVertical, Trash2 } from 'lucide-react';

export function PlanningGrid() {
  const rooms = usePlannerStore((state) => state.rooms);

  return (
    <div className="flex-1 h-full overflow-y-auto custom-scrollbar bg-[#111520] p-6 lg:p-8">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-7xl mx-auto">
        {rooms.map((room) => (
          <RoomDroppable key={room.id} room={room} />
        ))}
      </div>
    </div>
  );
}

function RoomDroppable({ room }: { room: any }) {
  const { setNodeRef, isOver } = useDroppable({
    id: `room-${room.id}`,
    data: {
      type: 'room',
      roomId: room.id,
    }
  });

  const itemIds = room.items.map((i: any) => i.instanceId);

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col rounded-2xl border border-dashed border-slate-700/60 bg-[#161c28]/60 backdrop-blur-sm overflow-hidden transition-all duration-300 relative",
        isOver && "border-emerald-500/50 bg-emerald-500/5 shadow-[0_0_25px_rgba(16,185,129,0.15)]"
      )}
    >
      <div className="p-5 border-b border-slate-700/50 bg-[#161c28]/80 flex justify-between items-center relative z-10">
        <div>
          <h3 className="text-lg font-bold tracking-wide text-white font-mono">{room.name}</h3>
          <p className="text-xs text-slate-400 mt-1 font-medium">{room.sqm} m² | Base Labor: {room.baseLaborCost}€</p>
        </div>
        <div className="text-[10px] uppercase font-bold tracking-widest px-2.5 py-1 bg-slate-900/80 rounded-lg text-slate-400 border border-slate-700/50">
          {room.items.length} items
        </div>
      </div>
      
      <div className="flex-1 p-5 min-h-[250px] flex flex-col gap-3 relative z-10">
        <SortableContext items={itemIds} strategy={verticalListSortingStrategy}>
          {room.items.length === 0 ? (
            <div className="flex-1 flex items-center justify-center border-2 border-dashed border-slate-700/40 rounded-xl text-slate-500 text-sm font-medium">
              Drag materials here
            </div>
          ) : (
            room.items.map((item: any) => (
              <SortableItem key={item.instanceId} item={item} roomId={room.id} />
            ))
          )}
        </SortableContext>
      </div>
    </div>
  );
}

function SortableItem({ item, roomId }: { item: any; roomId: string }) {
  const catalogItem = CATALOG.find(c => c.id === item.catalogItemId);
  const removeItem = usePlannerStore((state) => state.removeItemFromRoom);

  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: item.instanceId,
    data: {
      type: 'sortableItem',
      instanceId: item.instanceId,
      roomId,
    }
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  if (!catalogItem) return null;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "flex items-center gap-3 p-3 bg-[#111520]/90 border border-slate-700/60 rounded-xl group touch-none hover:border-slate-600 transition-colors shadow-sm",
        isDragging && "opacity-50 z-50 ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-950/30"
      )}
    >
      <div {...attributes} {...listeners} className="cursor-grab text-slate-600 hover:text-slate-400 p-1">
        <GripVertical size={16} />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-200 truncate">{catalogItem.name}</p>
        <p className="text-[11px] text-slate-400 font-medium mt-0.5">
          {catalogItem.cost.toLocaleString()}€ {catalogItem.costType === 'per_sqm' ? '/ m²' : 'Fixed'}
        </p>
      </div>
      <button 
        onClick={() => removeItem(item.instanceId, roomId)}
        className="opacity-0 group-hover:opacity-100 p-2 text-slate-500 hover:text-red-400 hover:bg-red-950/30 transition-all rounded-lg"
      >
        <Trash2 size={16} />
      </button>
    </div>
  );
}
