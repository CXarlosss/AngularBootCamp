import { useState, useMemo, useCallback } from 'react';
import { MapPin, X, Search, Building } from 'lucide-react';
import { properties } from '../../../../../shared/src/data/properties';

interface PropertySelectorProps {
  selectedPropertyId: string | null;
  onSelect: (id: string) => void;
  onClear: () => void;
}

export function PropertySelector({ selectedPropertyId, onSelect, onClear }: PropertySelectorProps) {
  const [searchTerm, setSearchTerm] = useState('');

  const handleSelect = useCallback((id: string) => () => onSelect(id), [onSelect]);

  const filteredProperties = useMemo(() => {
    return properties.filter(p => 
      p.title.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.district.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [searchTerm]);

  return (
    <div className="flex flex-col space-y-3 mb-6 bg-slate-900/50 p-4 rounded-xl border border-slate-800">
      <div className="flex justify-between items-center mb-1">
        <div className="flex items-center gap-2">
          <Building size={16} className="text-emerald-500" />
          <h2 className="text-sm font-semibold text-slate-300">Vincular Inmueble</h2>
        </div>
        {selectedPropertyId && (
          <button 
            onClick={onClear}
            className="text-xs text-slate-400 hover:text-emerald-400 flex items-center gap-1 transition-colors px-2 py-1 rounded-md bg-slate-800/50 hover:bg-slate-800"
          >
            <X size={14} /> Desvincular
          </button>
        )}
      </div>

      <div className="relative">
        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
        <input 
          type="text"
          placeholder="Buscar por zona o título..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder:text-slate-600 focus:outline-none focus:border-emerald-500/50 focus:ring-1 focus:ring-emerald-500/50 transition-all"
        />
      </div>
      
      <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
        {filteredProperties.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-4">No se encontraron inmuebles.</p>
        ) : (
          filteredProperties.map((prop) => {
            const isSelected = selectedPropertyId === prop.id;
            return (
              <button
                key={prop.id}
                onClick={handleSelect(prop.id)}
                className={`flex items-center justify-between p-3 rounded-lg border text-left transition-all ${
                  isSelected 
                    ? 'border-emerald-500 bg-emerald-950/30 shadow-sm shadow-emerald-900/20' 
                    : 'border-slate-800 bg-slate-950 hover:border-slate-700 hover:bg-slate-800/80'
                }`}
              >
                <div className="flex flex-col min-w-0 pr-4">
                  <span className="font-medium text-sm text-slate-200 truncate">{prop.title}</span>
                  <div className="flex items-center text-xs text-slate-400 gap-1 mt-1">
                    <MapPin size={12} className={isSelected ? "text-emerald-500" : "text-slate-500"} />
                    <span className="truncate">{prop.district}</span>
                  </div>
                </div>
                <div className={`font-bold whitespace-nowrap ${isSelected ? 'text-emerald-400' : 'text-slate-300'}`}>
                  {prop.price.toLocaleString('es-ES')} €
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
