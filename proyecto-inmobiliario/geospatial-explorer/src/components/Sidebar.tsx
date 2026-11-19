import { useMapStore } from '../store/useMapStore';
import { Filters } from './Filters';
import { Bed, Maximize, MapPin, X, ArrowRightLeft } from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const { visibleProperties, setHoveredPropertyId, hoveredPropertyId, setSelectedPropertyId } = useMapStore();

  const handleCardClick = (propertyId: string) => {
    setSelectedPropertyId(propertyId);
  };

  return (
    <div 
      className={`absolute inset-y-0 left-0 z-40 md:relative w-[85%] md:w-[400px] h-full flex flex-col bg-slate-900 border-r border-slate-800 shadow-2xl transform transition-transform duration-300 ease-in-out ${
        isOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
      }`}
    >
      <div className="p-4 border-b border-slate-800 flex flex-col gap-4 sticky top-0 bg-slate-900/95 backdrop-blur z-20">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
              GeoExplorer
            </h1>
            <p className="text-slate-400 text-sm">Explorador Inmobiliario Premium</p>
          </div>
          <button 
            onClick={onClose}
            className="md:hidden text-slate-400 hover:text-white bg-slate-800 p-2 rounded-md"
          >
            <X size={20} />
          </button>
        </div>
        
        <Filters />

        <div className="flex justify-between items-center text-sm">
          <span className="text-slate-400">
            Mostrando <strong className="text-white">{visibleProperties.length}</strong> propiedades visibles
          </span>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto custom-scrollbar p-4 flex flex-col gap-4">
        {visibleProperties.length === 0 ? (
          <div className="text-center text-slate-500 mt-10">
            No hay propiedades en el área actual con los filtros seleccionados.
          </div>
        ) : (
          visibleProperties.map(property => {
            const rent = property.estimatedMonthlyRent || 0;
            const expenses = property.operatingExpenses || 0;
            const capRate = rent > 0 ? (((rent * 12) - expenses) / property.price) * 100 : 0;
            
            return (
            <div 
              key={property.id}
              className={`shrink-0 glassmorphism rounded-xl overflow-hidden cursor-pointer transition-all duration-300 transform flex flex-col ${hoveredPropertyId === property.id ? 'scale-[1.02] border-blue-500 shadow-[0_0_15px_rgba(59,130,246,0.3)]' : 'border-slate-700/50 hover:border-slate-600'}`}
              onMouseEnter={() => setHoveredPropertyId(property.id)}
              onMouseLeave={() => setHoveredPropertyId(null)}
              onClick={() => handleCardClick(property.id)}
            >
              <div className="h-32 w-full relative">
                <img 
                  src={property.imageUrl || `https://source.unsplash.com/800x600/?house,${property.district}`} 
                  alt={property.title}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <div className="absolute top-2 right-2 flex flex-col gap-1 items-end">
                  <div className="bg-black/60 backdrop-blur-md px-2 py-1 rounded text-xs font-semibold text-white">
                    {(property.price / property.sqm).toFixed(0)} €/m²
                  </div>
                  {capRate > 0 && (
                    <div className="bg-emerald-500/80 backdrop-blur-md px-2 py-1 rounded text-xs font-bold text-white shadow-sm">
                      Cap Rate {capRate.toFixed(1)}%
                    </div>
                  )}
                </div>
              </div>
              <div className="p-4 flex-1 flex flex-col">
                <div className="flex justify-between items-start mb-2">
                  <h3 className="font-semibold text-white truncate pr-2">{property.title}</h3>
                  <span className="text-blue-400 font-bold whitespace-nowrap">
                    {new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 }).format(property.price)}
                  </span>
                </div>
                
                <div className="flex items-center gap-4 text-xs text-slate-400 mb-4">
                  <div className="flex items-center gap-1">
                    <MapPin size={14} className="text-slate-500" />
                    {property.district}
                  </div>
                  <div className="flex items-center gap-1">
                    <Bed size={14} className="text-slate-500" />
                    {property.bedrooms} hab.
                  </div>
                  <div className="flex items-center gap-1">
                    <Maximize size={14} className="text-slate-500" />
                    {property.sqm} m²
                  </div>
                </div>

                <div className="mt-auto w-full py-2 bg-slate-800 hover:bg-blue-600 text-white rounded font-medium transition-colors flex items-center justify-center text-sm border border-slate-700 hover:border-blue-500">
                  Ver Detalles
                </div>
              </div>
            </div>
          )})
        )}
      </div>
    </div>
  );
}
