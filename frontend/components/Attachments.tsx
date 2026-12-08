'use client';

import { useEffect, useRef, useState, type DragEvent } from 'react';
import { api, uploadFile } from '@/lib/api';
import { ACCEPT, extOf, fileProblem, MAX_FILES } from '@/lib/files';
import { formatSize } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { Attachment } from '@/lib/types';
import Icon from './Icon';

export default function Attachments({ taskId }: { taskId: string }) {
  const { fail, toast } = useStore();
  const [files, setFiles] = useState<Attachment[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [over, setOver] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let alive = true;
    api<{ attachments: Attachment[] }>(`/tasks/${taskId}/attachments`)
      .then((data) => alive && setFiles(data.attachments))
      .catch(fail)
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [taskId, fail]);

  async function upload(list: FileList | File[]) {
    const picked = Array.from(list);
    let count = files.length;
    setUploading(true);
    for (const file of picked) {
      if (count >= MAX_FILES) {
        toast(`Máximo ${MAX_FILES} archivos por tarea`, 'error');
        break;
      }
      const problem = fileProblem(file);
      if (problem) {
        toast(problem, 'error');
        continue;
      }
      try {
        const saved = await uploadFile(taskId, file);
        setFiles((current) => [...current, saved]);
        count++;
      } catch (e) {
        fail(e);
      }
    }
    setUploading(false);
    if (input.current) input.current.value = '';
  }

  async function remove(file: Attachment) {
    try {
      await api(`/tasks/${taskId}/attachments/${file.id}`, 'DELETE');
      setFiles((current) => current.filter((f) => f.id !== file.id));
    } catch (e) {
      fail(e);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setOver(false);
    if (e.dataTransfer.files.length) upload(e.dataTransfer.files);
  }

  const url = (f: Attachment) => `/api/tasks/${taskId}/attachments/${f.id}`;

  return (
    <section className="card">
      <div className="card-head">
        <div>
          <h3>Archivos adjuntos</h3>
          <p className="muted small">PDF, imágenes o documentos de hasta 5 MB</p>
        </div>
      </div>

      <div className="tiles">
        <div
          className={`tile drop${over ? ' over' : ''}`}
          onDragOver={(e) => {
            e.preventDefault();
            setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={onDrop}
        >
          <button className="tile-btn" onClick={() => input.current?.click()} disabled={uploading}>
            <Icon name="upload" size={20} />
            <strong>{uploading ? 'Subiendo…' : 'Subir archivo'}</strong>
            <small className="muted">o arrástralo aquí</small>
          </button>
          <input ref={input} type="file" multiple hidden aria-label="Subir archivo" accept={ACCEPT} onChange={(e) => e.target.files && upload(e.target.files)} />
        </div>

        {!loading &&
          files.map((f) => (
            <div className="tile file" key={f.id}>
              <div className="tile-preview">
                {f.isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="thumb" src={url(f)} alt="" />
                ) : (
                  <span className="filetype">{extOf(f.name).slice(0, 4)}</span>
                )}
              </div>
              <span className="file-name" title={f.name}>
                {f.name}
              </span>
              <span className="faint small">{formatSize(f.size)}</span>
              <div className="tile-tools">
                {f.isImage && (
                  <a className="icon-btn" href={url(f)} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${f.name}`}>
                    <Icon name="eye" size={15} />
                  </a>
                )}
                <a className="icon-btn" href={url(f)} download={f.name} aria-label={`Descargar ${f.name}`}>
                  <Icon name="download" size={15} />
                </a>
                <button className="icon-btn" onClick={() => remove(f)} aria-label={`Eliminar ${f.name}`}>
                  <Icon name="trash" size={15} />
                </button>
              </div>
            </div>
          ))}
      </div>
    </section>
  );
}
