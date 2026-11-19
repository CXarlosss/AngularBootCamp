import { useState, useEffect } from 'react';
import { api } from '../../../shared/src/lib/apiClient';
import type { PropertySummary } from '../../../shared/src/types';
import { X, Search, Loader2 } from 'lucide-react';

interface AddPropertyModalProps {
  portfolioId: string;
  existingPropertyIds: string[];
  isOpen: boolean;
  onClose: () => void;
  onAdd: (portfolioId: string, propertyId: string, downPayment: number, actualPurchasePrice: number) => Promise<void>;
}

export const AddPropertyModal = ({ portfolioId, existingPropertyIds, isOpen, onClose, onAdd }: AddPropertyModalProps) => {
  const [properties, setProperties] = useState<PropertySummary[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPropId, setSelectedPropId] = useState<string | null>(null);
  const [downPayment, setDownPayment] = useState<number>(0);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      api.getProperties()
        .then(setProperties)
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const selectedProp = properties.find(p => p.id === selectedPropId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    setSubmitting(true);
    try {
      await onAdd(portfolioId, selectedProp.id, downPayment, selectedProp.price);
      onClose();
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-700 w-full max-w-md rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
        <div className="p-4 border-b border-slate-800 flex justify-between items-center bg-slate-900/90">
          <h2 className="text-xl font-bold text-white">Añadir Propiedad</h2>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1">
            <X size={20} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 text-slate-400 gap-3">
              <Loader2 size={32} className="animate-spin text-blue-500" />
              <span>Cargando catálogo...</span>
            </div>
          ) : (
            <form id="add-prop-form" onSubmit={handleSubmit} className="space-y-6">
              
              <div className="space-y-2">
                <label className="text-sm font-medium text-slate-300 flex items-center gap-2">
                  <Search size={16} /> Selecciona un Inmueble
                </label>
                <div className="grid grid-cols-1 gap-2 max-h-64 overflow-y-auto pr-2 custom-scrollbar border border-slate-800 rounded-lg p-2 bg-slate-950/50">
                  {properties.map(p => {
                    const isExisting = existingPropertyIds.includes(p.id);
                    return (
                    <div 
                      key={p.id}
                      onClick={() => { 
                        if (isExisting) return;
                        setSelectedPropId(p.id); 
                        setDownPayment(p.price * 0.2); 
                      }}
                      className={`p-3 rounded-lg transition-all border 
                        ${isExisting ? 'opacity-50 cursor-not-allowed bg-slate-900 border-slate-800' : 'cursor-pointer'}
                        ${!isExisting && selectedPropId === p.id ? 'bg-blue-600/20 border-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.2)]' : ''}
                        ${!isExisting && selectedPropId !== p.id ? 'bg-slate-800 border-slate-700 hover:bg-slate-700' : ''}`}
                    >
                      <div className="flex justify-between items-start">
                        <h4 className="font-semibold text-slate-200 text-sm truncate">{p.title}</h4>
                        {isExisting && <span className="text-[10px] uppercase text-slate-500 font-bold ml-2">Ya añadido</span>}
                      </div>
                      <div className="flex justify-between mt-1 text-xs text-slate-400">
                        <span>{p.city}</span>
                        <span className="font-bold text-blue-400">{new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(p.price)}</span>
                      </div>
                    </div>
                  )})}
                </div>
              </div>

              {selectedProp && (
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <label className="text-sm font-medium text-slate-300">Entrada Económica (Down Payment)</label>
                  <div className="flex items-center gap-3">
                    <span className="text-2xl text-slate-500">€</span>
                    <input 
                      type="number"
                      value={downPayment}
                      onChange={(e) => setDownPayment(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-white text-lg focus:ring-2 focus:ring-blue-500 outline-none transition-shadow"
                      min={0}
                      max={selectedProp.price}
                    />
                  </div>
                  <div className="flex justify-between text-xs mt-1">
                    <span className="text-slate-500">Precio Total: €{selectedProp.price.toLocaleString('es-ES')}</span>
                    <span className={downPayment < selectedProp.price * 0.2 ? 'text-amber-500' : 'text-emerald-500'}>
                      {((downPayment / selectedProp.price) * 100).toFixed(1)}% del total
                    </span>
                  </div>
                </div>
              )}
            </form>
          )}
        </div>

        <div className="p-4 border-t border-slate-800 bg-slate-900/90 flex justify-end gap-3 shrink-0">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 transition-colors">
            Cancelar
          </button>
          <button 
            type="submit" 
            form="add-prop-form"
            disabled={!selectedPropId || submitting}
            className="px-6 py-2 rounded-lg text-sm font-bold bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
            {submitting ? 'Añadiendo...' : 'Añadir Inmueble'}
          </button>
        </div>
      </div>
    </div>
  );
};
