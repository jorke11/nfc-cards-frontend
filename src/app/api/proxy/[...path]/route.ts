import { NextRequest, NextResponse } from 'next/server';
import { getToken } from 'next-auth/jwt';

// Some backend endpoints (e.g. GET /subscriptions/me with no subscription)
// respond with an empty body — response.json() would throw on that.
async function parseResponseBody(response: Response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const pathArray = params.path;
    const pathString = pathArray.join('/');
    const backendUrl = `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL}/${pathString}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    const response = await fetch(backendUrl, {
      method: 'GET',
      headers,
    });

    const data = await parseResponseBody(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const pathArray = params.path;
    const pathString = pathArray.join('/');
    const backendUrl = `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL}/${pathString}`;

    const body = await request.json();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    const response = await fetch(backendUrl, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
    });

    const data = await parseResponseBody(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const pathArray = params.path;
    const pathString = pathArray.join('/');
    const backendUrl = `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL}/${pathString}`;

    const body = await request.json();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    const response = await fetch(backendUrl, {
      method: 'PUT',
      headers,
      body: JSON.stringify(body),
    });

    const data = await parseResponseBody(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const pathArray = params.path;
    const pathString = pathArray.join('/');
    const backendUrl = `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL}/${pathString}`;

    const body = await request.json();

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    const response = await fetch(backendUrl, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(body),
    });

    const data = await parseResponseBody(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { path: string[] } }
) {
  try {
    const token = await getToken({
      req: request,
      secret: process.env.NEXTAUTH_SECRET,
    });

    const pathArray = params.path;
    const pathString = pathArray.join('/');
    const backendUrl = `${process.env.BACKEND_API_URL || process.env.NEXT_PUBLIC_API_URL}/${pathString}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (token?.accessToken) {
      headers.Authorization = `Bearer ${token.accessToken}`;
    }

    // DELETE requests may or may not include a JSON body
    let body: string | undefined;
    try {
      const parsed = await request.json();
      body = JSON.stringify(parsed);
    } catch {
      body = undefined;
    }

    const response = await fetch(backendUrl, {
      method: 'DELETE',
      headers,
      body,
    });

    const data = await parseResponseBody(response);

    return NextResponse.json(data, { status: response.status });
  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { error: 'Internal Server Error' },
      { status: 500 }
    );
  }
}
