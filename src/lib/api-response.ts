import { NextResponse } from "next/server";

export function success<T>(data: T, status: number = 200) {
  return NextResponse.json({ success: true, data }, { status });
}

export function error(message: string, status: number = 400) {
  return NextResponse.json({ success: false, error: message }, { status });
}

export function serverError(err: unknown) {
  console.error(err);
  const message = err instanceof Error ? err.message : "Internal server error";
  return NextResponse.json(
    { success: false, error: message },
    { status: 500 }
  );
}
