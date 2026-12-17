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
        { autorizado: false, error: 'Configuración de servidor incompleta.' },
        { status: 500 }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
      auth: { persistSession: false },
    });

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();

    if (!email || !email.includes('@')) {
      return NextResponse.json(
        { autorizado: false, error: 'Ingresa un correo electrónico válido.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from('accesos_inventario')
      .select('expira_en')
      .ilike('email', email)
      .order('expira_en', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json(
        { autorizado: false, error: 'Este correo no cuenta con una invitación activa.' },
        { status: 403 }
      );
    }

    if (data.expira_en && new Date() > new Date(data.expira_en)) {
      return NextResponse.json(
        { autorizado: false, error: 'Tu invitación ha expirado.' },
        { status: 403 }
      );
    }

    return NextResponse.json({ autorizado: true });
  } catch (err) {
    console.error('Error en /api/verificar-acceso-inventario:', err);
    return NextResponse.json(
      { autorizado: false, error: 'Ocurrió un error al verificar.' },
      { status: 500 }
    );
  }
}