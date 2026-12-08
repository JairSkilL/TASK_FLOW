import { NextResponse, type NextRequest } from 'next/server';

// Primera barrera: sin cookie de sesión no se entra a las páginas privadas.
// La validación real del token la hace el backend en cada petición.
export function proxy(request: NextRequest) {
  if (!request.cookies.has('pf_token')) {
    return NextResponse.redirect(new URL('/login', request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/dashboard/:path*',
    '/tareas/:path*',
    '/favoritos/:path*',
    '/calendario/:path*',
    '/perfil/:path*',
    '/configuracion/:path*',
    '/admin/:path*',
    '/cambiar-clave',
  ],
};
