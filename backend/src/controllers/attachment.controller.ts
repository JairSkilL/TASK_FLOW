import type { Request, Response } from 'express';
import { isValidObjectId } from 'mongoose';
import { Attachment } from '../models/Attachment';
import { HttpError } from '../utils/httpError';
import { param } from '../utils/http';
import { findOwnTask } from './task.controller';

const MAX_FILES = 10;

interface FileType {
  mime: string;
  inline: boolean;
  valid: (b: Buffer) => boolean;
}

const startsWith = (b: Buffer, hex: string) => b.subarray(0, hex.length / 2).toString('hex') === hex;
const zip = (b: Buffer) => startsWith(b, '504b0304');
const ole = (b: Buffer) => startsWith(b, 'd0cf11e0a1b11ae1');

// El tipo se decide por la extensión permitida y se comprueba contra el contenido real del archivo.
const TYPES: Record<string, FileType> = {
  pdf: { mime: 'application/pdf', inline: false, valid: (b) => b.subarray(0, 5).toString('latin1') === '%PDF-' },
  png: { mime: 'image/png', inline: true, valid: (b) => startsWith(b, '89504e47') },
  jpg: { mime: 'image/jpeg', inline: true, valid: (b) => startsWith(b, 'ffd8ff') },
  jpeg: { mime: 'image/jpeg', inline: true, valid: (b) => startsWith(b, 'ffd8ff') },
  webp: {
    mime: 'image/webp',
    inline: true,
    valid: (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP',
  },
  doc: { mime: 'application/msword', inline: false, valid: ole },
  xls: { mime: 'application/vnd.ms-excel', inline: false, valid: ole },
  docx: {
    mime: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    inline: false,
    valid: zip,
  },
  xlsx: {
    mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    inline: false,
    valid: zip,
  },
  txt: { mime: 'text/plain; charset=utf-8', inline: false, valid: (b) => !b.includes(0) },
};

function cleanName(raw: unknown): string {
  let name = typeof raw === 'string' ? raw : '';
  try {
    name = decodeURIComponent(name);
  } catch {
    /* se usa tal cual */
  }
  // eslint-disable-next-line no-control-regex
  name = name.replace(/[\\/\u0000-\u001f]/g, '_').trim();
  if (name.length > 100) {
    const dot = name.lastIndexOf('.');
    name = name.slice(0, 90) + (dot > 0 ? name.slice(dot) : '');
  }
  return name;
}

const toJSON = (a: { _id: unknown; name: string; mime: string; size: number; createdAt?: Date }) => ({
  id: String(a._id),
  name: a.name,
  mime: a.mime,
  size: a.size,
  isImage: a.mime.startsWith('image/'),
  createdAt: a.createdAt ?? null,
});

export async function listAttachments(req: Request, res: Response): Promise<void> {
  const task = await findOwnTask(req, res);
  const files = await Attachment.find({ task: task._id, user: res.locals.userId }).sort({ createdAt: 1 });
  res.json({ attachments: files.map(toJSON) });
}

// El archivo llega como cuerpo binario; el nombre viaja en la cabecera X-Filename.
export async function uploadAttachment(req: Request, res: Response): Promise<void> {
  const task = await findOwnTask(req, res);
  const body: unknown = req.body;
  const name = cleanName(req.headers['x-filename']);
  const ext = name.includes('.') ? name.slice(name.lastIndexOf('.') + 1).toLowerCase() : '';
  const type = TYPES[ext];

  if (!name || !type) {
    throw new HttpError(400, 'Tipo de archivo no permitido. Usa PDF, Word, Excel, TXT o imágenes (PNG, JPG, WebP).');
  }
  if (!Buffer.isBuffer(body) || body.length === 0) throw new HttpError(400, 'El archivo está vacío');
  if (!type.valid(body)) throw new HttpError(400, 'El contenido del archivo no coincide con su tipo');
  if ((await Attachment.countDocuments({ task: task._id })) >= MAX_FILES) {
    throw new HttpError(400, `Máximo ${MAX_FILES} archivos por tarea`);
  }

  const file = await Attachment.create({
    task: task._id,
    user: res.locals.userId,
    name,
    mime: type.mime,
    size: body.length,
    data: body,
  });
  res.status(201).json({ attachment: toJSON(file) });
}

async function findOwnAttachment(req: Request, res: Response, withData: boolean) {
  const task = await findOwnTask(req, res);
  const attId = param(req, 'attId');
  if (!isValidObjectId(attId)) throw new HttpError(404, 'Archivo no encontrado');
  const query = Attachment.findOne({ _id: attId, task: task._id, user: res.locals.userId });
  const file = await (withData ? query.select('+data') : query);
  if (!file) throw new HttpError(404, 'Archivo no encontrado');
  return file;
}

export async function downloadAttachment(req: Request, res: Response): Promise<void> {
  const file = await findOwnAttachment(req, res, true);
  const ext = file.name.slice(file.name.lastIndexOf('.') + 1).toLowerCase();
  const inline = TYPES[ext]?.inline === true;

  res.status(200);
  res.setHeader('Content-Type', file.mime);
  res.setHeader('Content-Length', String(file.data.length));
  res.setHeader('Content-Disposition', `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(file.name)}`);
  res.setHeader('Cache-Control', 'private, max-age=300');
  res.end(file.data);
}

export async function deleteAttachment(req: Request, res: Response): Promise<void> {
  const file = await findOwnAttachment(req, res, false);
  await file.deleteOne();
  res.status(204).end();
}
