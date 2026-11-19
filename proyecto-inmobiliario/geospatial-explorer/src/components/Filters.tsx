import { useQueryState, parseAsInteger } from 'nuqs';
import { useEffect } from 'react';
import { useMapStore } from '../store/useMapStore';

export function Filters() {
  const {
    minPrice, setMinPrice,
    maxPrice, setMaxPrice,
    minRooms, setMinRooms,
    minSqm, setMinSqm,
    minYield, setMinYield,
    selectedNeighborhoods, toggleNeighborhood
  } = useMapStore();

  // nuqs for URL sync
  const [urlMinPrice, setUrlMinPrice] = useQueryState('minPrice', parseAsInteger.withDefault(0));
  const [urlMaxPrice, setUrlMaxPrice] = useQueryState('maxPrice', parseAsInteger.withDefault(2000000));
  const [urlMinRooms, setUrlMinRooms] = useQueryState('minRooms', parseAsInteger.withDefault(1));
  const [urlMinSqm, setUrlMinSqm] = useQueryState('minSqm', parseAsInteger.withDefault(0));
  const [urlMinYield, setUrlMinYield] = useQueryState('minYield', parseAsInteger.withDefault(0));

  // Sync URL -> Store on load
  useEffect(() => {
    setMinPrice(urlMinPrice);
    setMaxPrice(urlMaxPrice);
    setMinRooms(urlMinRooms);
    setMinSqm(urlMinSqm);
    setMinYield(urlMinYield);
  }, [urlMinPrice, urlMaxPrice, urlMinRooms, urlMinSqm, urlMinYield, setMinPrice, setMaxPrice, setMinRooms, setMinSqm, setMinYield]);

  // Sync Store -> URL when UI changes
  const handleMinPriceChange = (val: number) => {
    setMinPrice(val);
    setUrlMinPrice(val);
  };
  const handleMaxPriceChange = (val: number) => {
    setMaxPrice(val);
    setUrlMaxPrice(val);
  };
  const handleMinRoomsChange = (val: number) => {
    setMinRooms(val);
    setUrlMinRooms(val);
  };
  const handleMinSqmChange = (val: number) => {
    setMinSqm(val);
    setUrlMinSqm(val);
  };
  const handleMinYieldChange = (val: number) => {
    setMinYield(val);
    setUrlMinYield(val);
  };

  const allNeighborhoods = ['Centro', 'Chamberí', 'Salamanca', 'Retiro', 'Tetuán', 'Moncloa', 'Arganzuela'];

  return (
    <div className="flex flex-col gap-6 p-5 bg-slate-900/60 backdrop-blur-xl rounded-2xl border border-slate-700/50 shadow-inner">
      <div className="flex items-center justify-between">
        <h3 className="font-bold text-lg text-white tracking-tight">Filtros Avanzados</h3>
      </div>
      
      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Rango de Precio</label>
        </div>
        <div className="flex gap-3 items-center">
          <div className="relative w-full">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">€</span>
            <input 
              type="number" 
              value={minPrice} 
              onChange={e => handleMinPriceChange(Number(e.target.value))}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg pl-7 pr-2 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium"
              placeholder="Min"
            />
          </div>
          <span className="text-slate-500 font-bold">-</span>
          <div className="relative w-full">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">€</span>
            <input 
              type="number" 
              value={maxPrice} 
              onChange={e => handleMaxPriceChange(Number(e.target.value))}
              className="w-full bg-slate-800/80 border border-slate-700 rounded-lg pl-7 pr-2 py-2 text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500 transition-all font-medium"
              placeholder="Max"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Habitaciones mínimas</label>
          <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-xs font-bold">{minRooms}+</span>
        </div>
        <input 
          type="range" 
          min="1" max="5" 
          value={minRooms}
          onChange={e => handleMinRoomsChange(Number(e.target.value))}
          className="w-full accent-blue-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Superficie mínima</label>
          <span className="bg-blue-500/20 text-blue-400 px-2 py-0.5 rounded text-xs font-bold">{minSqm} m²</span>
        </div>
        <input 
          type="range" 
          min="0" max="200" step="10"
          value={minSqm}
          onChange={e => handleMinSqmChange(Number(e.target.value))}
          className="w-full accent-blue-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex justify-between items-center">
          <label className="text-sm font-medium text-slate-300">Rentabilidad Mínima (Net Yield)</label>
          <span className="bg-emerald-500/20 text-emerald-400 px-2 py-0.5 rounded text-xs font-bold">{minYield}%</span>
        </div>
        <input 
          type="range" 
          min="0" max="10" step="0.5"
          value={minYield}
          onChange={e => handleMinYieldChange(Number(e.target.value))}
          className="w-full accent-emerald-500 h-1.5 bg-slate-700 rounded-lg appearance-none cursor-pointer"
        />
      </div>

      <div className="flex flex-col gap-3">
        <label className="text-sm font-medium text-slate-300">Barrios Destacados</label>
        <div className="flex flex-wrap gap-2">
          {allNeighborhoods.map(neighborhood => {
            const isSelected = selectedNeighborhoods.includes(neighborhood);
            return (
              <button
                key={neighborhood}
                onClick={() => toggleNeighborhood(neighborhood)}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 border ${
                  isSelected 
                    ? 'bg-blue-600 border-blue-500 text-white shadow-[0_0_10px_rgba(37,99,235,0.3)]' 
                    : 'bg-slate-800/80 border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'
                }`}
              >
                {neighborhood}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
