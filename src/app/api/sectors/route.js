import dbConnect from '@/lib/db';
import Sector from '@/models/Sector';
import { NextResponse } from 'next/server';

function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

export async function GET() {
  await dbConnect();
  const sectors = await Sector.find({}).sort({ name: 1 }).lean();
  return NextResponse.json({ data: sectors });
}

export async function POST(req) {
  await dbConnect();
  const body = await req.json();
  const { name } = body;

  if (!name || !name.trim()) {
    return NextResponse.json({ error: 'Sector name is required' }, { status: 400 });
  }

  const slug = slugify(name);

  const existing = await Sector.findOne({ slug });
  if (existing) {
    return NextResponse.json({ error: 'A sector with this name already exists' }, { status: 409 });
  }

  const sector = await Sector.create({ name: name.trim(), slug });
  return NextResponse.json({ data: sector }, { status: 201 });
}
