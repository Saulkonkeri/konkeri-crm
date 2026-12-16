import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (!supabaseUrl || !serviceRoleKey) {
      console.error('Faltan variables de entorno de Supabase en el servidor');
      return NextResponse.json(
        { error: 'Configuración de servidor incompleta' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const nombres = String(body.nombres || '').trim();
    const telefono = String(body.telefono || '').trim();
    const ciudad_residencia = String(body.ciudad || '').trim();

    if (!nombres || !email.includes('@') || !email.includes('.')) {
      return NextResponse.json({ error: 'Datos inválidos' }, { status: 400 });
    }

    const payload: Record<string, any> = {
      nombres,
      telefono,
      email,
      ciudad_residencia,
      tipo: 'prospecto',
      origen_captacion: String(body.origen_captacion || 'Landing - Registro General'),
      campana: String(body.campana || 'Tráfico Web General'),
      estado: 'Interesado',
      temperatura: '☀️ Tibio',
      created_at: new Date().toISOString(),
    };

    if (body.estado_acceso) {
      payload.estado_acceso = body.estado_acceso;
    }

    const { error } = await supabaseAdmin
      .from('clientes')
      .upsert([payload], { onConflict: 'email' });

    if (error) {
      console.error('Error Supabase registrar-lead:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Error en /api/registrar-lead:', err);
    return NextResponse.json({ error: 'Error interno' }, { status: 500 });
  }
}