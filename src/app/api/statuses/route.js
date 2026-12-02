import dbConnect from '@/lib/db';
import Status from '@/models/Status';
import { NextResponse } from 'next/server';

// Convenience endpoint: GET /api/statuses?sector_id=xxx
// Also used by the Admin panel to list ALL statuses grouped by sector.
export async function GET(req) {
  await dbConnect();
  const { searchParams } = new URL(req.url);
  const sectorId = searchParams.get('sector_id');

  const filter = sectorId ? { sector_id: sectorId } : {};
  const statuses = await Status.find(filter).populate('sector_id', 'name slug').lean();

  return NextResponse.json({ data: statuses });
}
