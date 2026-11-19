import { DndContext, PointerSensor, MouseSensor, TouchSensor, useSensor, useSensors, DragOverlay } from '@dnd-kit/core';
import type { DragEndEvent } from '@dnd-kit/core';
import { useState, useEffect } from 'react';
import './index.css';
import { SidebarCatalog } from './components/SidebarCatalog';
import { PlanningGrid } from './components/PlanningGrid';
import { BudgetPanel } from './components/BudgetPanel';
import { Toolbar } from './components/Toolbar';
import { usePlannerStore, CATALOG } from './store/usePlannerStore';
import { PaintBucket, Hammer, Wrench, GripVertical, Calculator } from 'lucide-react';
import { usePlannerParams } from './hooks/usePlannerParams';

function App() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const [activeType, setActiveType] = useState<string | null>(null);
  const [isCatalogOpen, setIsCatalogOpen] = useState(false);
  const [isBudgetOpen, setIsBudgetOpen] = useState(false);
  const { propertyId } = usePlannerParams();
  
  const addItemToRoom = usePlannerStore(state => state.addItemToRoom);
  const reorderItemInRoom = usePlannerStore(state => state.reorderItemInRoom);
  const moveItem = usePlannerStore(state => state.moveItem);
  const loadProperty = usePlannerStore(state => state.loadProperty);
  const rooms = usePlannerStore(state => state.rooms);

  useEffect(() => {
    if (propertyId) {
      loadProperty(propertyId);
    }
  }, [propertyId, loadProperty]);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } })
  );

  const handleDragStart = (event: any) => {
    setActiveId(event.active.id);
    setActiveType(event.active.data.current?.type);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveId(null);
    setActiveType(null);
    
    const { active, over } = event;
    if (!over) return;

    const activeType = active.data.current?.type;
    const overType = over.data.current?.type;

    if (activeType === 'catalogItem') {
      const catalogItemId = active.data.current?.catalogItemId;
      
      let roomId = null;
      if (overType === 'room') roomId = over.id.toString().replace('room-', '');
      else if (overType === 'sortableItem') roomId = over.data.current?.roomId;

      if (catalogItemId && roomId) {
        addItemToRoom(catalogItemId, roomId);
      }
    } else if (activeType === 'sortableItem') {
      const fromRoomId = active.data.current?.roomId;
      const instanceId = active.data.current?.instanceId;
      
      let toRoomId = null;
      if (overType === 'room') toRoomId = over.id.toString().replace('room-', '');
      else if (overType === 'sortableItem') toRoomId = over.data.current?.roomId;

      if (fromRoomId && toRoomId && instanceId) {
        if (fromRoomId === toRoomId) {
          // Reorder in same room
          const room = rooms.find(r => r.id === fromRoomId);
          if (room) {
            const oldIndex = room.items.findIndex(i => i.instanceId === active.id);
            const newIndex = room.items.findIndex(i => i.instanceId === over.id);
            if (oldIndex !== newIndex && newIndex !== -1) {
              reorderItemInRoom(fromRoomId, oldIndex, newIndex);
            }
          }
        } else {
          // Move to different room
          const toRoom = rooms.find(r => r.id === toRoomId);
          if (toRoom) {
            let newIndex = toRoom.items.findIndex(i => i.instanceId === over.id);
            if (newIndex === -1) newIndex = toRoom.items.length;
            moveItem(instanceId, fromRoomId, toRoomId, newIndex);
          }
        }
      }
    }
  };

  const renderDragOverlay = () => {
    if (!activeId || !activeType) return null;

    if (activeType === 'catalogItem') {
      const item = CATALOG.find((c) => `catalog-${c.id}` === activeId);
      if (!item) return null;
      const Icon = item.category === 'material' ? PaintBucket : item.category === 'labor' ? Wrench : Hammer;

      return (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-emerald-500/50 bg-[#161c28]/95 backdrop-blur-xl shadow-[0_20px_40px_rgba(0,0,0,0.6)] shadow-emerald-500/20 scale-105 rotate-2 cursor-grabbing pointer-events-none select-none w-72">
          <div className="text-emerald-400">
            <GripVertical size={16} />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between items-center mb-0.5">
              <h3 className="text-sm font-semibold text-slate-100 truncate pr-2">{item.name}</h3>
              <span className="text-[9px] uppercase tracking-widest font-bold px-1.5 py-0.5 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                {item.category === 'material' ? 'MAT' : item.category === 'labor' ? 'LAB' : 'MIX'}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <Icon size={12} className="text-slate-400" />
              <p className="text-xs font-mono text-emerald-400 font-semibold">
                ${item.cost.toLocaleString()} {item.costType === 'per_sqm' ? '/ m²' : 'Fixed'}
              </p>
            </div>
          </div>
        </div>
      );
    }

    if (activeType === 'sortableItem') {
      return (
        <div className="flex items-center gap-3 p-3 rounded-xl border border-indigo-500/50 bg-[#161c28]/95 backdrop-blur-xl shadow-[0_20px_40px_rgba(0,0,0,0.6)] shadow-indigo-500/20 scale-105 -rotate-1 cursor-grabbing pointer-events-none select-none w-64">
          <div className="text-indigo-400">
            <GripVertical size={16} />
          </div>
          <span className="text-xs font-bold tracking-wider text-indigo-300 uppercase font-mono">
            Repositioning item...
          </span>
        </div>
      );
    }

    return null;
  };

  return (
    <DndContext sensors={sensors} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex flex-col h-screen w-screen overflow-hidden bg-background text-foreground relative">
        <Toolbar />
        <div className="flex-1 flex overflow-hidden relative">
          
          {/* Mobile Overlay Background */}
          {(isCatalogOpen || isBudgetOpen) && (
            <div 
              className="lg:hidden absolute inset-0 bg-black/50 z-20 backdrop-blur-sm"
              onClick={() => { setIsCatalogOpen(false); setIsBudgetOpen(false); }}
            />
          )}

          <SidebarCatalog mobileOpen={isCatalogOpen} />
          
          <div className="flex-1 min-w-0 h-full relative">
            <PlanningGrid />
          </div>

          <BudgetPanel mobileOpen={isBudgetOpen} />
          
        </div>

        {/* Mobile Navigation Bar */}
        <div className="lg:hidden flex items-center justify-around bg-slate-900 border-t border-slate-800 p-3 z-40">
          <button 
            onClick={() => { setIsCatalogOpen(!isCatalogOpen); setIsBudgetOpen(false); }}
            className={`flex flex-col items-center gap-1 ${isCatalogOpen ? 'text-emerald-400' : 'text-slate-400'}`}
          >
            <Hammer size={20} />
            <span className="text-[10px] font-bold">Catálogo</span>
          </button>
          <button 
            onClick={() => { setIsBudgetOpen(!isBudgetOpen); setIsCatalogOpen(false); }}
            className={`flex flex-col items-center gap-1 ${isBudgetOpen ? 'text-indigo-400' : 'text-slate-400'}`}
          >
            <Calculator size={20} />
            <span className="text-[10px] font-bold">Presupuesto</span>
          </button>
        </div>

      </div>
      <DragOverlay dropAnimation={null}>
        {renderDragOverlay()}
      </DragOverlay>
    </DndContext>
  );
}

export default App;
