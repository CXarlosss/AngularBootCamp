import { useState } from 'react';
import { useMapStore } from '../store/useMapStore';
import { useProperties } from '../hooks/useProperties';
import { X, ArrowRightLeft, PenTool, MapPin, Bed, Maximize, Calendar, PiggyBank, TrendingUp, Calculator, Plus, Check } from 'lucide-react';

export function PropertySlideOver() {
  const { selectedPropertyId, setSelectedPropertyId } = useMapStore();
  const { properties } = useProperties();

  const [showToast, setShowToast] = useState(false);

  if (!selectedPropertyId) return null;

  const property = properties.find(p => p.id === selectedPropertyId);
  if (!property) return null;

  const handleAddToCanvas = () => {
    // Inject to canvas silently
    window.dispatchEvent(new CustomEvent('add-property-to-canvas', { detail: property }));
    
    // Show toast temporarily
    setShowToast(true);
    setTimeout(() => setShowToast(false), 2500);
  };

  const handleRenovate = () => {
    window.dispatchEvent(new CustomEvent('proptech-navigate', { 
      detail: { path: `/planner?propertyId=${property.id}` } 
    }));
  };

  const handleSimulate = () => {
    window.dispatchEvent(new CustomEvent('open-mortgage-simulator', { detail: property }));
  };

  const formatter = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  const pricePerSqm = property.price / property.sqm;
  const rent = property.estimatedMonthlyRent || 0;
  const expenses = property.operatingExpenses || 0;
  
  const grossYield = rent > 0 ? ((rent * 12) / property.price) * 100 : 0;
  const netYield = rent > 0 ? (((rent * 12) - expenses) / property.price) * 100 : 0;

  return (
    <>
      {/* Backdrop overlay para pantallas pequeñas o para destacar el slide-over */}
      <div 
        className="fixed inset-0 bg-black/40 z-40 backdrop-blur-sm transition-opacity"
        onClick={() => setSelectedPropertyId(null)}
      />
      
      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 z-50 w-full max-w-md bg-slate-900 border-l border-slate-700 shadow-2xl transform transition-transform duration-300 ease-in-out translate-x-0 flex flex-col">
        {/* Header con imagen */}
        <div className="relative h-64 shrink-0">
          <img 
            src={property.imageUrl || `https://source.unsplash.com/800x600/?house,${property.district}`} 
            alt={property.title}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/40 to-transparent" />
          
          <button 
            onClick={() => setSelectedPropertyId(null)}
            className="absolute top-4 right-4 bg-black/50 hover:bg-black/80 text-white p-2 rounded-full backdrop-blur transition-colors"
          >
            <X size={20} />
          </button>
          
          <div className="absolute bottom-4 left-4 right-4">
            <div className="flex justify-between items-end">
              <div>
                <div className="flex gap-2 items-center mb-1">
                  <span className="bg-blue-600/90 text-white text-xs font-bold px-2 py-1 rounded backdrop-blur">
                    {property.city}
                  </span>
                  <span className="bg-slate-800/80 text-slate-200 text-xs font-medium px-2 py-1 rounded backdrop-blur">
                    {property.district}
                  </span>
                </div>
                <h2 className="text-2xl font-bold text-white leading-tight drop-shadow-md">
                  {property.title}
                </h2>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          
          {/* Precio principal */}
          <div className="flex justify-between items-center bg-slate-800/50 p-4 rounded-xl border border-slate-700">
            <div>
              <p className="text-slate-400 text-sm font-medium">Precio de Venta</p>
              <p className="text-3xl font-black text-white">{formatter.format(property.price)}</p>
            </div>
            <div className="text-right">
              <p className="text-slate-400 text-sm font-medium">Precio por m²</p>
              <p className="text-xl font-bold text-blue-400">{formatter.format(pricePerSqm)}/m²</p>
            </div>
          </div>

          {/* Características */}
          <div>
            <h3 className="text-lg font-semibold text-white mb-3">Características</h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center gap-3 bg-slate-800/30 p-3 rounded-lg border border-slate-700/50">
                <Bed className="text-slate-400" size={20} />
                <div>
                  <p className="text-xs text-slate-500">Habitaciones</p>
                  <p className="text-sm font-semibold text-slate-200">{property.bedrooms}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-slate-800/30 p-3 rounded-lg border border-slate-700/50">
                <Maximize className="text-slate-400" size={20} />
                <div>
                  <p className="text-xs text-slate-500">Superficie</p>
                  <p className="text-sm font-semibold text-slate-200">{property.sqm} m²</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-slate-800/30 p-3 rounded-lg border border-slate-700/50">
                <MapPin className="text-slate-400" size={20} />
                <div>
                  <p className="text-xs text-slate-500">Distrito</p>
                  <p className="text-sm font-semibold text-slate-200 truncate w-24">{property.district}</p>
                </div>
              </div>
              <div className="flex items-center gap-3 bg-slate-800/30 p-3 rounded-lg border border-slate-700/50">
                <Calendar className="text-slate-400" size={20} />
                <div>
                  <p className="text-xs text-slate-500">Construcción</p>
                  <p className="text-sm font-semibold text-slate-200">{property.yearBuilt || 'N/A'}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Finanzas estimadas */}
          {rent > 0 && (
            <div>
              <h3 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                <PiggyBank size={18} className="text-emerald-400" />
                Potencial de Inversión
              </h3>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 rounded-lg bg-emerald-900/20 border border-emerald-500/20">
                  <span className="text-slate-300">Alquiler Mensual Est.</span>
                  <span className="font-bold text-emerald-400">{formatter.format(rent)}</span>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700 text-center">
                    <p className="text-xs text-slate-400 mb-1">Rentabilidad Bruta</p>
                    <p className="text-xl font-bold text-white">{grossYield.toFixed(2)}%</p>
                  </div>
                  <div className="p-3 rounded-lg bg-slate-800/50 border border-slate-700 text-center relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-8 h-8 bg-blue-500/20 blur-xl rounded-full" />
                    <p className="text-xs text-slate-400 mb-1">Cap Rate (Neto)</p>
                    <p className="text-xl font-bold text-blue-400 flex items-center justify-center gap-1">
                      {netYield.toFixed(2)}%
                      <TrendingUp size={14} />
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-slate-800 bg-slate-900/95 backdrop-blur shrink-0 grid grid-cols-3 gap-2">
          <button 
            onClick={handleSimulate}
            className="flex items-center justify-center gap-1 py-3 rounded-lg font-semibold bg-emerald-600 hover:bg-emerald-500 text-white transition-colors text-sm"
          >
            <Calculator size={16} />
            Simulador
          </button>
          <button 
            onClick={handleAddToCanvas}
            className={`flex items-center justify-center gap-1 py-3 rounded-lg font-semibold transition-colors text-sm ${
              showToast 
                ? 'bg-emerald-600/20 text-emerald-400 border border-emerald-500/50' 
                : 'bg-blue-600 hover:bg-blue-500 text-white'
            }`}
          >
            {showToast ? (
              <>
                <Check size={16} />
                Añadido al Canvas
              </>
            ) : (
              <>
                <Plus size={16} />
                Añadir al Canvas
              </>
            )}
          </button>
          <button 
            onClick={handleRenovate}
            className="flex items-center justify-center gap-1 py-3 rounded-lg font-semibold bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white transition-colors text-sm"
          >
            <PenTool size={16} />
            Reforma
          </button>
        </div>
      </div>
    </>
  );
}
