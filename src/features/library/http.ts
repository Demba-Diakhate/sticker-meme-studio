import { NextResponse } from 'next/server';

export function jsonError(status: number, message: string) {
  return NextResponse.json({ error: message }, { status });
}

export function libraryErrorResponse(error: unknown) {
  void error;
  return jsonError(500, 'Bibliothèque momentanément indisponible.');
}
