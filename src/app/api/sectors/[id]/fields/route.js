import dbConnect from '@/lib/db';
import CustomField, { FIELD_TYPES } from '@/models/CustomField';
import { NextResponse } from 'next/server';

function slugifyKey(text) {
  return text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/(^_|_$)+/g, '');
}

// GET /api/sectors/:id/fields -> list dynamic field definitions for a sector
export async function GET(req, { params }) {
  await dbConnect();
  const fields = await CustomField.find({ sector_id: params.id }).sort({ createdAt: 1 }).lean();
  return NextResponse.json({ data: fields });
}

// POST /api/sectors/:id/fields -> define a new dynamic field for the sector
// Body: { label, type, options?: string[], required?: boolean }
export async function POST(req, { params }) {
  await dbConnect();
  const body = await req.json();
  const { label, type, options, required } = body;

  if (!label || !label.trim()) {
    return NextResponse.json({ error: 'label is required' }, { status: 400 });
  }
  if (!FIELD_TYPES.includes(type)) {
    return NextResponse.json({ error: `type must be one of ${FIELD_TYPES.join(', ')}` }, { status: 400 });
  }
  if (type === 'select' && (!options || options.length === 0)) {
    return NextResponse.json({ error: 'select fields require at least one option' }, { status: 400 });
  }

  const key = slugifyKey(label);

  try {
    const field = await CustomField.create({
      sector_id: params.id,
      key,
      label: label.trim(),
      type,
      options: type === 'select' ? options : [],
      required: !!required,
    });
    return NextResponse.json({ data: field }, { status: 201 });
  } catch (err) {
    if (err.code === 11000) {
      return NextResponse.json(
        { error: 'A field with an equivalent key already exists in this sector' },
        { status: 409 }
      );
    }
    return NextResponse.json({ error: 'Failed to create field' }, { status: 500 });
  }
}
