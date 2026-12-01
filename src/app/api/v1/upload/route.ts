import { NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import path from 'path';
import { requireAuth } from '@/lib/auth-server';

const ALLOWED_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
};

const MAX_BYTES = 15 * 1024 * 1024; // 15MB

// POST /api/v1/upload - Authenticated media upload (saves to public/uploads on VPS/local)
export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.errorResponse) return auth.errorResponse;

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: 'No file uploaded' }, { status: 400 });
    }

    const ext = ALLOWED_TYPES[file.type];
    if (!ext) {
      return NextResponse.json(
        { success: false, error: 'Unsupported file type. Upload JPG, PNG, WebP, GIF, MP4, or WebM.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json(
        { success: false, error: 'File exceeds 15MB size limit.' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const filename = `hc_${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');

    try {
      await mkdir(uploadsDir, { recursive: true });
      await writeFile(path.join(uploadsDir, filename), buffer);
      return NextResponse.json({
        success: true,
        url: `/uploads/${filename}`,
        mediaType: file.type.startsWith('video/') ? 'video' : 'image',
        storage: 'disk',
      });
    } catch {
      // Graceful fallback for read-only serverless filesystems (e.g. Vercel preview)
      if (file.size <= 2 * 1024 * 1024 && file.type.startsWith('image/')) {
        const base64 = `data:${file.type};base64,${buffer.toString('base64')}`;
        return NextResponse.json({
          success: true,
          url: base64,
          mediaType: 'image',
          storage: 'inline',
        });
      }
      return NextResponse.json(
        { success: false, error: 'Server storage is read-only; paste an external image URL or deploy on VPS.' },
        { status: 500 }
      );
    }
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Upload failed' },
      { status: 500 }
    );
  }
}

