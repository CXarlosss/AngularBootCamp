import React, { useEffect, useState } from 'react';
import { useProjectStore } from '../../../../shared/src/lib/useProjectStore';
import { FolderGit2, Plus, Check, ChevronDown, Loader2 } from 'lucide-react';

export const ProjectSelector: React.FC = () => {
  const { projects, activeProjectId, loadProjects, setActiveProject, createProject, isLoading } = useProjectStore();
  const [isOpen, setIsOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newProjectName, setNewProjectName] = useState('');

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const activeProject = projects.find(p => p.id === activeProjectId);

  const handleSelect = (id: string) => {
    setActiveProject(id);
    setIsOpen(false);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProjectName.trim()) return;
    
    setIsCreating(true);
    try {
      await createProject(newProjectName);
      setNewProjectName('');
      setIsOpen(false);
    } catch (err) {
      console.error("Failed to create project", err);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 bg-slate-900/50 hover:bg-slate-800 border border-slate-700/50 rounded-md transition-all group"
      >
        <FolderGit2 size={16} className="text-indigo-400 group-hover:text-indigo-300" />
        <span className="text-sm font-medium text-slate-200 min-w-[120px] text-left truncate">
          {isLoading && !projects.length ? 'Cargando...' : activeProject?.name || 'Seleccionar Proyecto'}
        </span>
        <ChevronDown size={14} className="text-slate-500" />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full right-0 mt-2 w-64 bg-slate-900 border border-slate-700 rounded-lg shadow-xl z-50 overflow-hidden backdrop-blur-xl">
            <div className="p-2 border-b border-slate-800">
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider px-2">Proyectos Activos</span>
            </div>
            
            <div className="max-h-64 overflow-y-auto py-1">
              {projects.length === 0 && !isLoading && (
                <div className="px-4 py-3 text-sm text-slate-500 text-center">No hay proyectos</div>
              )}
              {projects.map(project => (
                <button
                  key={project.id}
                  onClick={() => handleSelect(project.id)}
                  className="w-full text-left px-4 py-2 text-sm flex items-center justify-between hover:bg-slate-800/50 transition-colors"
                >
                  <span className={activeProjectId === project.id ? 'text-indigo-400 font-medium' : 'text-slate-300'}>
                    {project.name}
                  </span>
                  {activeProjectId === project.id && <Check size={14} className="text-indigo-400" />}
                </button>
              ))}
            </div>

            <div className="p-2 border-t border-slate-800 bg-slate-900/50">
              <form onSubmit={handleCreate} className="flex gap-2">
                <input
                  type="text"
                  value={newProjectName}
                  onChange={(e) => setNewProjectName(e.target.value)}
                  placeholder="Nuevo proyecto..."
                  className="flex-1 bg-slate-950 border border-slate-700 rounded px-2 py-1.5 text-sm text-slate-200 focus:outline-none focus:border-indigo-500 transition-colors"
                  disabled={isCreating}
                />
                <button
                  type="submit"
                  disabled={!newProjectName.trim() || isCreating}
                  className="p-1.5 bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 hover:text-indigo-300 rounded border border-indigo-500/20 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isCreating ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                </button>
              </form>
            </div>
          </div>
        </>
      )}
    </div>
  );
};
