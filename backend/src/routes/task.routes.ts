import express, { Router } from 'express';
import * as files from '../controllers/attachment.controller';
import * as tasks from '../controllers/task.controller';
import { authenticate } from '../middleware/auth';

export const taskRoutes = Router();

taskRoutes.use(authenticate(false)); // Todas las rutas de tareas requieren sesión.

taskRoutes.get('/', tasks.listTasks);
taskRoutes.post('/', tasks.createTask);
taskRoutes.get('/:id', tasks.getTask);
taskRoutes.patch('/:id', tasks.updateTask);
taskRoutes.delete('/:id', tasks.deleteTask);

taskRoutes.post('/:id/subtasks', tasks.addSubtask);
taskRoutes.patch('/:id/subtasks/:subId', tasks.updateSubtask);
taskRoutes.delete('/:id/subtasks/:subId', tasks.deleteSubtask);

taskRoutes.get('/:id/attachments', files.listAttachments);
// Cuerpo binario de hasta 5 MB, solo para esta ruta y solo con sesión válida.
taskRoutes.post('/:id/attachments', express.raw({ type: () => true, limit: '5mb' }), files.uploadAttachment);
taskRoutes.get('/:id/attachments/:attId', files.downloadAttachment);
taskRoutes.delete('/:id/attachments/:attId', files.deleteAttachment);
