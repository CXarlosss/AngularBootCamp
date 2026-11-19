import { uuidv7 } from 'uuidv7';
import { Task } from '@/features/tasks/schemas/task.schema';

export function generateMassivePayload(count: number): Task[] {
  const tasks: Task[] = [];
  
  const priorities: Task['priority'][] = ['urgent', 'high', 'medium', 'low'];
  const statuses: Task['status'][] = ['todo', 'in_progress', 'done'];

  for (let i = 0; i < count; i++) {
    const isDGR = Math.random() > 0.8;
    const awb = `AWB-${Math.floor(10000 + Math.random() * 90000)}`;
    const dgrCode = isDGR ? `DGR-${['RCL', 'RDS', 'MAG', 'CAO'][Math.floor(Math.random() * 4)]}` : '';
    
    // Para inserciones secuenciales masivas iniciales, toString(36) con padding
    // nos da un string alfanumérico perfectamente ordenable por LexoRank.
    // padStart(5, '0') nos da espacio para ~60 millones de tareas consecutivas.
    const orderRank = i.toString(36).padStart(5, '0');

    tasks.push({
      id: uuidv7(),
      title: `${awb} ${dgrCode ? `[${dgrCode}] ` : ''}Cargo Manifest ${i}`,
      description: `Flight simulation payload. Cargo type: ${isDGR ? 'Hazardous' : 'Standard'}`,
      status: statuses[Math.floor(Math.random() * statuses.length)],
      priority: priorities[Math.floor(Math.random() * priorities.length)],
      tags: isDGR ? ['cargo', 'dgr'] : ['cargo'],
      dueDate: null,
      snoozedUntil: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      orderRank: orderRank,
    });
  }

  return tasks;
}
