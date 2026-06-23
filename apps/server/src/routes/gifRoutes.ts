import { Router } from 'express';
import multer from 'multer';
import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import { createGifFromImages } from '../services/imageToGifService.js';
import { createMattedGif } from '../services/mattingService.js';
import { cleanupWorkspace, createWorkspace } from '../services/workspaceService.js';
import { createGifFromVideo } from '../services/videoToGifService.js';
import { adjustGif } from '../services/adjustService.js';
import {
  adjustOptionsSchema,
  imageToGifOptionsSchema,
  mattingOptionsSchema,
  parseJsonOptions,
  videoToGifOptionsSchema
} from '../utils/validation.js';

export const gifRoutes = Router();

const upload = multer({
  dest: path.join(process.cwd(), '.uploads'),
  limits: {
    fileSize: 200 * 1024 * 1024,
    files: 220
  }
});

function assertFile(file: Express.Multer.File | undefined, message: string): Express.Multer.File {
  if (!file) throw new Error(message);
  return file;
}

async function cleanupUploads(files: Express.Multer.File[]): Promise<void> {
  await Promise.all(files.map((file) => rm(file.path, { force: true })));
}

gifRoutes.post('/from-images', upload.array('images', 200), async (req, res, next) => {
  const workspace = await createWorkspace();
  try {
    await mkdir(workspace.input, { recursive: true });
    const options = parseJsonOptions(req.body.options, imageToGifOptionsSchema);
    const files = (req.files ?? []) as Express.Multer.File[];
    const output = await createGifFromImages(files, options, workspace);
    res.download(output, 'images.gif', async (error) => {
      await cleanupUploads(files);
      await cleanupWorkspace(workspace);
      if (error) next(error);
    });
  } catch (error) {
    await cleanupUploads(((req.files ?? []) as Express.Multer.File[]) ?? []);
    await cleanupWorkspace(workspace);
    next(error);
  }
});

gifRoutes.post('/from-video', upload.single('video'), async (req, res, next) => {
  const workspace = await createWorkspace();
  try {
    const options = parseJsonOptions(req.body.options, videoToGifOptionsSchema);
    const file = assertFile(req.file, '请上传视频文件。');
    const output = await createGifFromVideo(file, options, workspace);
    res.download(output, 'video.gif', async (error) => {
      await cleanupUploads([file]);
      await cleanupWorkspace(workspace);
      if (error) next(error);
    });
  } catch (error) {
    await cleanupUploads(req.file ? [req.file] : []);
    await cleanupWorkspace(workspace);
    next(error);
  }
});

gifRoutes.post('/matting', upload.single('gif'), async (req, res, next) => {
  const workspace = await createWorkspace();
  try {
    const options = parseJsonOptions(req.body.options, mattingOptionsSchema);
    const file = assertFile(req.file, '请上传 GIF 文件。');
    const output = await createMattedGif(file, options, workspace);
    res.download(output, 'matting.gif', async (error) => {
      await cleanupUploads([file]);
      await cleanupWorkspace(workspace);
      if (error) next(error);
    });
  } catch (error) {
    await cleanupUploads(req.file ? [req.file] : []);
    await cleanupWorkspace(workspace);
    next(error);
  }
});

gifRoutes.post('/adjust', upload.single('gif'), async (req, res, next) => {
  const workspace = await createWorkspace();
  try {
    const options = parseJsonOptions(req.body.options, adjustOptionsSchema);
    const file = assertFile(req.file, '请上传 GIF 文件。');
    const output = await adjustGif(file, options, workspace);
    res.download(output, 'adjusted.gif', async (error) => {
      await cleanupUploads([file]);
      await cleanupWorkspace(workspace);
      if (error) next(error);
    });
  } catch (error) {
    await cleanupUploads(req.file ? [req.file] : []);
    await cleanupWorkspace(workspace);
    next(error);
  }
});
