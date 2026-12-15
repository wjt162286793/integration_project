import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Button, message, Table, Modal } from 'antd';
import { type FileRecord, fileListApi, deleteFileApi } from '@/api/index';
import { getAuthToken } from '../../../../shared/auth-runtime'

import './index.less';

// 1MB大小
const ONE_MB = 1024 * 1024;
const CHUNK_SIZE = 5 * ONE_MB; // 5MB 分片
const ALLOWED_EXTENSIONS = ['.jpg', '.jpeg', '.png', '.zip', '.rar'];
const MAX_FILE_SIZE = 1000 * ONE_MB;

const formatBeijingTime = (value: string | number | Date) => {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat('zh-CN', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).format(date).replace(/\//g, '-');
};

// 生成上传ID
const genUploadId = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(20)), byte => byte.toString(16).padStart(2, '0')).join('')

const isProxy = typeof window !== 'undefined' && window.location.pathname.startsWith('/bigdata-sub-api');
const isSubFlag = typeof window !== 'undefined' && !!window.__POWERED_BY_WUJIE__;
const fileModeBase = isProxy || isSubFlag ? '/bigdata-sub-api/fileMode' : '/fileMode';

const FileUploader: React.FC = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [progress, setProgress] = useState(0);
  const [, setUploadedBytes] = useState(0);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentFileRef = useRef<File | null>(null);
  const uploadIdRef = useRef<string>('');
  const nextChunkRef = useRef<number>(0);
  const totalChunksRef = useRef<number>(0);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const pausedRef = useRef<boolean>(false);
  const [fileList, setFileList] = useState<FileRecord[]>([]);

  const columns = [
    {
      title: '文件名',
      dataIndex: 'name',
      key: 'name',
    },
    {
      title: '文件类型',
      dataIndex: 'extension',
      key: 'extension',
    },
    {
      title: '文件hash',
      dataIndex: 'hash',
      key: 'hash',
    },
    {
      title: '文件大小',
      dataIndex: 'size',
      key: 'size',
      render: (text: number) => `${(text / ONE_MB).toFixed(2)}MB`,
    },
    {
      title: '上传时间',
      dataIndex: 'time',
      key: 'time',
      render: (time: string | number | Date) => formatBeijingTime(time),
    },
    {
      title: '操作',
      dataIndex: 'operation',
      key: 'operation',
      render: (_text: unknown, record: FileRecord) => (
        <>
          <Button onClick={() => downLoadHandler(record)} type="text">下载</Button>
          <Button onClick={() => showModal(record)} type="text">删除</Button>
        </>
      ),
    },
  ];

  const getFileList = () => {
    return fileListApi()
      .then((res) => {
        if (res?.code !== 200 || !Array.isArray(res.data)) {
          setFileList([]);
          message.error(res?.msg || '文件列表加载失败');
          return false;
        }
        setFileList(res.data);
        return true;
      })
      .catch((error: unknown) => {
        setFileList([]);
        message.error((error instanceof Error && error.message) || '文件列表加载失败');
        return false;
      });
  };

  const downLoadHandler = async (record: FileRecord) => {
    const tusId = record.tus_id || record.hash;
    const token = getAuthToken();
    if (!token) {
      message.error('登录状态已失效，请重新登录');
      return;
    }
    try {
      const response = await fetch(
        `${fileModeBase}/download/${encodeURIComponent(tusId)}`,
        { headers: { authorization: `Bearer ${token}` } }
      );
      const contentType = response.headers.get('content-type') || '';
      if (!response.ok || contentType.includes('application/json')) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result?.msg || '文件下载失败');
      }

      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = record.name || tusId;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (error) {
      message.error((error instanceof Error && error.message) || '文件下载失败');
    }
  };

  const deleteHandler = (record: FileRecord) => {
    deleteFileApi({ hash: record.hash })
      .then((res) => {
        if (res?.code !== 200) {
          message.error(res?.msg || '删除文件失败');
          return;
        }
        message.success('文件已删除');
        getFileList();
      })
      .catch((error: unknown) => {
        message.error((error instanceof Error && error.message) || '删除文件失败');
      });
  };

  // 校验文件
  const validateFile = (file: File): boolean => {
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    if (!ALLOWED_EXTENSIONS.includes(ext)) {
      message.error(`不支持的文件类型，仅支持 ${ALLOWED_EXTENSIONS.join('、')}`);
      return false;
    }
    if (file.size > MAX_FILE_SIZE) {
      message.error('文件大小不能超过 1GB');
      return false;
    }
    if (file.size === 0) {
      message.error('文件不能为空');
      return false;
    }
    return true;
  };

  // 选择文件
  const handleFileSelect = (file: File | null) => {
    if (isUploading) {
      message.info('请先暂停当前上传，再选择其他文件')
      return
    }
    if (!file) return;
    if (!validateFile(file)) return;
    currentFileRef.current = file;
    uploadIdRef.current = genUploadId();
    nextChunkRef.current = 0;
    totalChunksRef.current = Math.ceil(file.size / CHUNK_SIZE);
    pausedRef.current = false;
    setIsPaused(false);
    setSelectedFileName(file.name);
    setProgress(0);
    setUploadedBytes(0);
  };

  // 上传单个分片
  const uploadChunk = (chunkIndex: number): Promise<void> => {
    return new Promise((resolve, reject) => {
      const file = currentFileRef.current;
      if (!file) {
        reject(new Error('no file'));
        return;
      }
      const start = chunkIndex * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const blob = file.slice(start, end);

      const formData = new FormData();
      formData.append('upload_id', uploadIdRef.current);
      formData.append('chunk_index', String(chunkIndex));
      formData.append('total_chunks', String(totalChunksRef.current));
      formData.append('filename', file.name);
      formData.append('chunk', blob, `chunk_${chunkIndex}`);

      const xhr = new XMLHttpRequest();
      xhrRef.current = xhr;
      xhr.open('POST', `${fileModeBase}/upload-chunk`);
      const token = getAuthToken();
      if (token) {
        xhr.setRequestHeader('authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (e) => {
        if (e.lengthComputable) {
          const chunkProgress = e.loaded / e.total;
          const totalUploaded = nextChunkRef.current * CHUNK_SIZE + chunkProgress * CHUNK_SIZE;
          const pct = Math.min(100, Math.round((totalUploaded / file.size) * 100));
          setProgress(pct);
          setUploadedBytes(Math.min(file.size, totalUploaded));
        }
      };

      xhr.onload = () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const response = JSON.parse(xhr.responseText)
            if (response?.code !== 200) throw new Error(response?.msg || '分片上传失败')
            resolve()
          } catch (error) {
            reject(new Error((error instanceof Error && error.message) || '分片上传响应无效'))
          }
        } else {
          let errorMessage = `分片上传失败 (${xhr.status})`
          try {
            errorMessage = JSON.parse(xhr.responseText)?.msg || errorMessage
          } catch { /* Keep the HTTP status message for non-JSON responses. */ }
          reject(new Error(errorMessage))
        }
      };
      xhr.onerror = () => reject(new Error('网络错误，分片上传失败'));
      xhr.onabort = () => reject(new Error('aborted'));

      xhr.send(formData);
    });
  };

  // 完成上传
  const completeUpload = (): Promise<{code: number; msg?: string; data?: {duplicate?: boolean}}> => {
    const file = currentFileRef.current;
    if (!file) return Promise.reject(new Error('no file'));
    const ext = '.' + (file.name.split('.').pop() || '').toLowerCase();
    const body = JSON.stringify({
      upload_id: uploadIdRef.current,
      filename: file.name,
      extension: ext.replace('.', ''),
      total_size: file.size,
    });
    return fetch(`${fileModeBase}/complete-upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        authorization: `Bearer ${getAuthToken() || ''}`,
      },
      body,
    }).then((res) => res.json());
  };

  // 开始/继续上传
  const startUpload = useCallback(async () => {
    if (!currentFileRef.current) {
      message.info('请先选择文件');
      return;
    }
    setIsUploading(true);
    setIsPaused(false);
    pausedRef.current = false;

    try {
      while (nextChunkRef.current < totalChunksRef.current) {
        if (pausedRef.current) break;
        await uploadChunk(nextChunkRef.current);
        nextChunkRef.current += 1;
        const file = currentFileRef.current;
        if (file) {
          const uploaded = Math.min(file.size, nextChunkRef.current * CHUNK_SIZE);
          setProgress(Math.min(100, Math.round((uploaded / file.size) * 100)));
          setUploadedBytes(uploaded);
        }
      }

      if (pausedRef.current) {
        setIsUploading(false);
        setIsPaused(true);
        return;
      }

      // 所有分片上传完成，调用完成接口
      setProgress(100);
      const res = await completeUpload();
      if (res?.code !== 200) {
        throw new Error(res?.msg || '文件记录保存失败');
      }
      const isDuplicate = res.data?.duplicate;
      message.success(isDuplicate ? '文件已存在，未重复保存' : '文件上传成功');

      // 清理
      currentFileRef.current = null;
      uploadIdRef.current = '';
      nextChunkRef.current = 0;
      totalChunksRef.current = 0;
      setSelectedFileName('');
      setProgress(0);
      setUploadedBytes(0);
      setIsUploading(false);
      getFileList();
    } catch (error) {
      if ((error instanceof Error && error.message) === 'aborted') {
        return; // 暂停导致的中止，不报错
      }
      setIsUploading(false);
      message.error((error instanceof Error && error.message) || '上传失败，请重试');
    }
  }, []);

  // 暂停上传
  const pauseUpload = () => {
    pausedRef.current = true;
    if (xhrRef.current) {
      xhrRef.current.abort();
      xhrRef.current = null;
    }
    setIsUploading(false);
    setIsPaused(true);
  };

  // 移除选中文件
  const removeSelectedFile = () => {
    if (isUploading) {
      pauseUpload();
    }
    currentFileRef.current = null;
    uploadIdRef.current = '';
    nextChunkRef.current = 0;
    totalChunksRef.current = 0;
    setSelectedFileName('');
    setProgress(0);
    setUploadedBytes(0);
    setIsPaused(false);
  };

  // 拖拽事件
  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFileSelect(e.dataTransfer.files[0]);
    }
  };

  useEffect(() => {
    getFileList();
    return () => {
      if (xhrRef.current) {
        xhrRef.current.abort();
      }
    };
  }, []);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeRecord, setActiveRecord] = useState<FileRecord | null>(null);
  const showModal = (record: FileRecord) => {
    setIsModalOpen(true);
    setActiveRecord(record);
  };
  const handleOk = () => {
    if (activeRecord) deleteHandler(activeRecord);
    handleCancel();
  };
  const handleCancel = () => {
    setIsModalOpen(false);
  };

  return (
    <div className="upload-container">
      <div
        className="drag-drop-area"
        onDragOver={handleDragOver}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <div className="drag-drop-icon">⬇</div>
        <div className="drag-drop-text">
          Drop here or <span className="browse-link">browse</span>
        </div>
        <div className="drag-drop-note">
          支持 jpg、jpeg、png、zip、rar 文件，每次只能选择一个，单个文件不超过 1GB。
          使用原生分片上传，相同内容会在上传完成后自动去重。
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept={ALLOWED_EXTENSIONS.join(',')}
          style={{ display: 'none' }}
          onChange={(e) => handleFileSelect(e.target.files?.[0] || null)}
        />
      </div>

      <div className="selected-file-name">
        <span>
          {selectedFileName ? (
            <>已选择文件：<strong title={selectedFileName}>{selectedFileName}</strong></>
          ) : (
            '尚未选择文件'
          )}
        </span>
        {selectedFileName && !isUploading && (
          <Button type="link" onClick={removeSelectedFile}>
            移除
          </Button>
        )}
      </div>

      {selectedFileName && (
        <div className="upload-progress">
          <div className="progress-bar">
            <div className="progress-fill" style={{ width: `${progress}%` }} />
          </div>
          <div className="progress-text">
            {isPaused ? '已暂停' : isUploading ? `上传中 ${progress}%` : `待上传 ${progress}%`}
          </div>
        </div>
      )}

      <div className="content">
        <Button
          type="primary"
          onClick={isUploading ? pauseUpload : startUpload}
          disabled={!selectedFileName}
        >
          {isUploading ? '暂停上传' : isPaused ? '继续上传' : '开始上传'}
        </Button>

        <Button onClick={getFileList} style={{ marginLeft: '16px' }}>
          刷新列表
        </Button>

        <Table
          style={{ marginTop: '16px' }}
          columns={columns}
          dataSource={fileList}
          pagination={false}
          rowKey={'hash'}
          scroll={{ y: '500px' }}
        />
      </div>

      <Modal
        title="删除"
        closable
        open={isModalOpen}
        onOk={handleOk}
        onCancel={handleCancel}
      >
        <p>确定要删除这个文件?</p>
      </Modal>
    </div>
  );
};

export default FileUploader;
